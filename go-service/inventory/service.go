package inventory

import (
	"database/sql"
	"errors"
)

var (
	ErrNoInventory    = errors.New("no inventory for this variant")
	ErrNotEnoughStock = errors.New("not enough stock")
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

// Available returns how many items of a variant can be sold.
func (s *Service) Available(variantID string) (int, error) {
	var stock int
	err := s.db.QueryRow(
		"SELECT quantity_available FROM inventories WHERE variant_id = $1", variantID,
	).Scan(&stock)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, ErrNoInventory
	}
	return stock, err
}

// Increase puts items back, for example when an order is cancelled.
func (s *Service) Increase(variantID string, quantity int) error {
	return s.update(ErrNoInventory,
		`UPDATE inventories SET quantity_available = quantity_available + $1
		 WHERE variant_id = $2`, quantity, variantID)
}

// Decrease takes items out for an order. Check and change are one statement,
// so two orders at the same time cannot take the same item.
func (s *Service) Decrease(variantID string, quantity int) error {
	return s.update(ErrNotEnoughStock,
		`UPDATE inventories SET quantity_available = quantity_available - $1
		 WHERE variant_id = $2 AND quantity_available >= $1`, quantity, variantID)
}

// update returns noMatch if the statement did not change any row.
func (s *Service) update(noMatch error, statement string, args ...any) error {
	result, err := s.db.Exec(statement, args...)
	if err != nil {
		return err
	}
	changed, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if changed == 0 {
		return noMatch
	}
	return nil
}
