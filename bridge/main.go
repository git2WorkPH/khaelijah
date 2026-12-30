package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"regexp"
	"sort"
	"unicode/utf8"
)

type request struct {
	Version  int      `json:"version"`
	Query    string   `json:"query"`
	Passages []string `json:"passages"`
}
type hit struct {
	Index int `json:"index"`
	Score int `json:"score"`
}

var words = regexp.MustCompile("[a-z0-9]+")

func rank(r io.Reader, w io.Writer) error {
	bad := fmt.Errorf("invalid request")
	raw, err := io.ReadAll(io.LimitReader(r, 65537))
	if err != nil || len(raw) > 65536 || !utf8.Valid(raw) {
		return bad
	}
	var input request
	d := json.NewDecoder(bytes.NewReader(raw))
	d.DisallowUnknownFields()
	if d.Decode(&input) != nil || d.Decode(new(any)) != io.EOF || input.Version != 1 || len(input.Query) > 256 || len(input.Passages) < 1 || len(input.Passages) > 32 {
		return bad
	}
	terms := words.FindAllString(string(bytes.ToLower([]byte(input.Query))), -1)
	if len(terms) == 0 {
		return bad
	}
	hits := []hit{}
	for i, text := range input.Passages {
		if len(text) == 0 || len(text) > 4096 {
			return bad
		}
		seen := map[string]bool{}
		for _, word := range words.FindAllString(string(bytes.ToLower([]byte(text))), -1) {
			seen[word] = true
		}
		score := 0
		for _, term := range terms {
			if seen[term] {
				score++
				delete(seen, term)
			}
		}
		if score > 0 {
			hits = append(hits, hit{i, score})
		}
	}
	sort.SliceStable(hits, func(i, j int) bool { return hits[i].Score > hits[j].Score })
	return json.NewEncoder(w).Encode(struct {
		Version int   `json:"version"`
		Hits    []hit `json:"hits"`
	}{1, hits})
}
func main() {
	if rank(os.Stdin, os.Stdout) != nil {
		os.Exit(2)
	}
}
