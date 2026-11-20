// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

package filestore

import (
	"context"
	"math"
	"testing"

	"github.com/wavetermdev/waveterm/pkg/wshrpc"
)

func TestReadAtBounds(t *testing.T) {
	for _, tc := range []struct {
		name   string
		offset int64
		size   int64
		want   string
	}{
		{name: "past eof", offset: 9, size: 1},
		{name: "overflowing end offset", offset: 1, size: math.MaxInt64, want: "bc"},
		{name: "zero length", offset: 1, size: 0},
	} {
		t.Run(tc.name, func(t *testing.T) {
			entry := makeCacheEntry("zone", "file")
			entry.File = &WaveFile{Size: 3, Opts: wshrpc.FileOpts{}}
			entry.DataEntries[0] = &DataCacheEntry{Data: make([]byte, partDataSize)}
			copy(entry.DataEntries[0].Data, "abc")
			offset, data, err := entry.readAt(context.Background(), tc.offset, tc.size, false)
			if err != nil {
				t.Fatal(err)
			}
			if offset != tc.offset || string(data) != tc.want {
				t.Fatalf("read = (%d, %q), want (%d, %q)", offset, data, tc.offset, tc.want)
			}
		})
	}
}
