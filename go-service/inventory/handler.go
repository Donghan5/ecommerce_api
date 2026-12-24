package inventory

import (
	"errors"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
)

type stockChange struct {
	VariantID string `json:"variant_id" binding:"required,uuid"`
	Quantity  int    `json:"quantity" binding:"required,min=1"`
}

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Register(router gin.IRouter) {
	router.GET("/inventory/check/:variant_id", h.check)
	router.POST("/inventory/increase", changeStock(h.service.Increase))
	router.POST("/inventory/decrease", changeStock(h.service.Decrease))
}

func (h *Handler) check(c *gin.Context) {
	stock, err := h.service.Available(c.Param("variant_id"))
	if err != nil {
		respondWithError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"stock": stock})
}

// changeStock handles both directions, which differ only in the service method.
func changeStock(change func(variantID string, quantity int) error) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request stockChange
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "variant_id and a positive quantity are required"})
			return
		}
		if err := change(request.VariantID, request.Quantity); err != nil {
			respondWithError(c, err)
			return
		}
		c.JSON(http.StatusOK, gin.H{"message": "Stock updated"})
	}
}

func respondWithError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, ErrNoInventory):
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
	case errors.Is(err, ErrNotEnoughStock):
		c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
	default:
		log.Println("Inventory:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not access the inventory"})
	}
}
