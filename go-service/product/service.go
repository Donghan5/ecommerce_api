package product

import (
	"database/sql"
	"time"
)

const selectProducts = "SELECT id, name, base_price, created_at FROM products"

type Product struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	BasePrice float64   `json:"base_price"`
	CreatedAt time.Time `json:"created_at"`
}

// fields returns the scan targets in the column order of selectProducts.
func (p *Product) fields() []any {
	return []any{&p.ID, &p.Name, &p.BasePrice, &p.CreatedAt}
}

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func (s *Service) All() ([]Product, error) {
	rows, err := s.db.Query(selectProducts)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	products := []Product{}
	for rows.Next() {
		var p Product
		if err := rows.Scan(p.fields()...); err != nil {
			return nil, err
		}
		products = append(products, p)
	}
	return products, rows.Err()
}

// ByID returns sql.ErrNoRows if the product does not exist.
func (s *Service) ByID(id string) (Product, error) {
	var p Product
	err := s.db.QueryRow(selectProducts+" WHERE id = $1", id).Scan(p.fields()...)
	return p, err
}
