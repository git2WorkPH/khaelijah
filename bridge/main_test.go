package main

import (
	"strings"
	"testing"
)

func TestRank(t *testing.T) {
	var out strings.Builder
	if rank(strings.NewReader(`{"version":1,"query":"Go go test","passages":["test","Go TEST","go","other"]}`), &out) != nil || strings.TrimSpace(out.String()) != `{"version":1,"hits":[{"index":1,"score":2},{"index":0,"score":1},{"index":2,"score":1}]}` {
		t.Fatal("ranking mismatch")
	}
	for _, s := range []string{"{", strings.Repeat("a", 65537), `{"version":2,"query":"a","passages":["a"]}`, `{"version":1,"query":"a","passages":["a"],"extra":0}`, `{"version":1,"query":"a","passages":["a"]}{}`} {
		if rank(strings.NewReader(s), &out) == nil {
			t.Fatal("invalid request accepted")
		}
	}
}
