//go:build sia2

package main

import "os"

func main() {
	img, mode, e := autonome()
	os.Exit(embarquer(os.Args[1:], img, mode, e))
}
