// Package compilateur fournit l'image initiale du compilateur écrit en SiAlors.
package compilateur

import _ "embed"

//go:embed amorce.sio
var image string

func Amorce() string { return image }

//go:embed independant.sia
var image2 string

func Amorce2() string { return image2 }
