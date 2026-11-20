// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

package wconfig

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"github.com/wavetermdev/waveterm/pkg/wavebase"
	"github.com/wavetermdev/waveterm/pkg/waveobj"
)

func TestWindowFramePreferencesPersist(t *testing.T) {
	previous := wavebase.ConfigHome_VarCache
	wavebase.ConfigHome_VarCache = t.TempDir()
	t.Cleanup(func() { wavebase.ConfigHome_VarCache = previous })
	values := waveobj.MetaMapType{
		"window:frameenabled":      false,
		"window:frameopacity":      float64(42),
		"window:frameinset":        float64(16),
		"window:frametransparency": false,
	}
	if err := SetBaseConfigValue(values); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(wavebase.ConfigHome_VarCache, SettingsFile))
	if err != nil {
		t.Fatal(err)
	}
	var restored SettingsType
	if err := json.Unmarshal(data, &restored); err != nil {
		t.Fatal(err)
	}
	if restored.WindowFrameEnabled == nil || *restored.WindowFrameEnabled || restored.WindowFrameOpacity == nil || *restored.WindowFrameOpacity != 42 || restored.WindowFrameInset == nil || *restored.WindowFrameInset != 16 || restored.WindowFrameTransparency == nil || *restored.WindowFrameTransparency {
		t.Fatalf("frame settings did not round trip: %s", data)
	}
}
