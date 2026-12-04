//go:build !windows

package main

import (
	"fmt"
	"os"
	"os/exec"
)

func hide(cmd *exec.Cmd) {}

func openDefault(url string) {
	_ = exec.Command("xdg-open", url).Start()
}

func fail(text string) {
	fmt.Fprintln(os.Stderr, text)
}
