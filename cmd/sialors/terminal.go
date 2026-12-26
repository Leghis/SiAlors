//go:build !sia2

package main

import "os"

func main() {
	img, mode, e := autonome()
	if e != nil || mode != 0 {
		os.Exit(embarquer(os.Args[1:], img, mode, e))
	}
	os.Exit(run(os.Args[1:], os.Stdout, os.Stderr))
}
