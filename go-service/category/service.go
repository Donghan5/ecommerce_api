package category

import (
	"context"
	"database/sql"
	"encoding/json"
	"log"
	"time"

	"github.com/redis/go-redis/v9"
)

const (
	// NestJS deletes this key when it changes a category.
	cacheKey = "category_tree"
	cacheTTL = 30 * time.Minute
)

// Node is a category with its subcategories.
type Node struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Children []*Node `json:"children"`
}

type row struct {
	id       string
	name     string
	parentID *string
}

type Service struct {
	db    *sql.DB
	cache *redis.Client
}

func NewService(db *sql.DB, cache *redis.Client) *Service {
	return &Service{db: db, cache: cache}
}

// Tree returns the top-level categories with their subcategories, from the cache if possible.
func (s *Service) Tree(ctx context.Context) ([]*Node, error) {
	if tree, ok := s.cachedTree(ctx); ok {
		return tree, nil
	}
	rows, err := s.readRows(ctx)
	if err != nil {
		return nil, err
	}
	tree := buildTree(rows)
	s.cacheTree(ctx, tree)
	return tree, nil
}

func (s *Service) cachedTree(ctx context.Context) ([]*Node, bool) {
	data, err := s.cache.Get(ctx, cacheKey).Bytes()
	if err != nil {
		return nil, false
	}
	var tree []*Node
	if err := json.Unmarshal(data, &tree); err != nil {
		return nil, false
	}
	return tree, true
}

// cacheTree only logs failures: the cache is an optimisation.
func (s *Service) cacheTree(ctx context.Context, tree []*Node) {
	data, err := json.Marshal(tree)
	if err == nil {
		err = s.cache.Set(ctx, cacheKey, data, cacheTTL).Err()
	}
	if err != nil {
		log.Println("Could not cache the category tree:", err)
	}
}

func (s *Service) readRows(ctx context.Context) ([]row, error) {
	result, err := s.db.QueryContext(ctx,
		"SELECT id, name, parent_id FROM categories ORDER BY display_order, name")
	if err != nil {
		return nil, err
	}
	defer result.Close()

	var rows []row
	for result.Next() {
		var r row
		if err := result.Scan(&r.id, &r.name, &r.parentID); err != nil {
			return nil, err
		}
		rows = append(rows, r)
	}
	return rows, result.Err()
}

// buildTree keeps the order of the rows on every level.
func buildTree(rows []row) []*Node {
	nodes := make(map[string]*Node, len(rows))
	for _, r := range rows {
		nodes[r.id] = &Node{ID: r.id, Name: r.name, Children: []*Node{}}
	}

	roots := []*Node{}
	for _, r := range rows {
		if r.parentID == nil {
			roots = append(roots, nodes[r.id])
		} else if parent, found := nodes[*r.parentID]; found {
			parent.Children = append(parent.Children, nodes[r.id])
		}
	}
	return roots
}
