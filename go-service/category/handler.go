package category

import (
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
	router.GET("/categories", h.tree)
}

func (h *Handler) tree(c *gin.Context) {
	tree, err := h.service.Tree(c.Request.Context())
	if err != nil {
		log.Println("Category tree:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not read the categories"})
		return
	}
	c.JSON(http.StatusOK, tree)
}
