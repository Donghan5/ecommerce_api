package product

import (
	"database/sql"
	"errors"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Register(router gin.IRouter) {
	router.GET("/products", h.list)
	router.GET("/products/:id", h.get)
}

func (h *Handler) list(c *gin.Context) {
	products, err := h.service.All()
	if err != nil {
		respondWithError(c, err)
		return
	}
	c.JSON(http.StatusOK, products)
}

func (h *Handler) get(c *gin.Context) {
	product, err := h.service.ByID(c.Param("id"))
	if err != nil {
		respondWithError(c, err)
		return
	}
	c.JSON(http.StatusOK, product)
}

func respondWithError(c *gin.Context, err error) {
	if errors.Is(err, sql.ErrNoRows) {
		c.JSON(http.StatusNotFound, gin.H{"error": "product not found"})
		return
	}
	log.Println("Products:", err)
	c.JSON(http.StatusInternalServerError, gin.H{"error": "could not read the products"})
}
