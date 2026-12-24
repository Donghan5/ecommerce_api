package category

import (
	"encoding/json"
	"testing"
)

func TestBuildTree(t *testing.T) {
	root, child := "root", "child"
	rows := []row{
		{id: "leaf", name: "Leaf", parentID: &child},
		{id: root, name: "Root"},
		{id: child, name: "Child", parentID: &root},
		{id: "other", name: "Other"},
	}

	got, _ := json.Marshal(buildTree(rows))
	want := `[{"id":"root","name":"Root","children":[` +
		`{"id":"child","name":"Child","children":[{"id":"leaf","name":"Leaf","children":[]}]}]},` +
		`{"id":"other","name":"Other","children":[]}]`
	if string(got) != want {
		t.Errorf("got  %s\nwant %s", got, want)
	}
}

func TestBuildTreeWithoutRowsIsAnEmptyList(t *testing.T) {
	if got, _ := json.Marshal(buildTree(nil)); string(got) != "[]" {
		t.Errorf("got %s", got)
	}
}
