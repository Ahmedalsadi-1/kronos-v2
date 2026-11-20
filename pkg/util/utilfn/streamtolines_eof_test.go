// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

package utilfn

import (
	"errors"
	"io"
	"testing"
	"time"
)

func TestReadLineWithTimeoutClosedChannel(t *testing.T) {
	lines := make(chan LineOutput, 1)
	lines <- LineOutput{Line: "version"}
	close(lines)
	line, err := ReadLineWithTimeout(lines, time.Second)
	if err != nil || line != "version" {
		t.Fatalf("buffered read = (%q, %v), want (version, nil)", line, err)
	}
	line, err = ReadLineWithTimeout(lines, time.Second)
	if !errors.Is(err, io.EOF) || line != "" {
		t.Fatalf("closed read = (%q, %v), want (empty, EOF)", line, err)
	}
}
