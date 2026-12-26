//go:build js && wasm

package main

import (
	"encoding/json"
	"sialors/programme"
	"syscall/js"
)

func installerContrat() {
	js.Global().Set("sialorsValider", js.FuncOf(func(_ js.Value, args []js.Value) any {
		var ch []programme.Champ
		if len(args) != 2 || json.Unmarshal([]byte(args[0].String()), &ch) != nil {
			return false
		}
		_, e := programme.Decoder(ch, args[1].String())
		return e == nil
	}))
}
