package main

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

// Le projet ne choisit ni compilateur, ni répertoire d'inclusion, ni option
// d'édition de liens. Le binaire terminé n'est jamais exécuté à la construction.
func fabriquerCalcul(source, sortie string, compiler bool) error {
	if _, err := os.Lstat(sortie); !os.IsNotExist(err) {
		return fmt.Errorf("sortie déjà présente ou inaccessible : %s", sortie)
	}
	dir, err := os.MkdirTemp(filepath.Dir(sortie), ".calcul-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(dir)
	dir, err = filepath.Abs(dir)
	if err != nil {
		return err
	}
	fichier := filepath.Join(dir, "calcul.c")
	if err := os.WriteFile(fichier, []byte(source), 0600); err != nil {
		return err
	}
	if !compiler {
		return os.Link(fichier, sortie)
	}
	if runtime.GOOS != "darwin" && runtime.GOOS != "linux" {
		return fmt.Errorf("construction native non qualifiée sur ce système. Utilisez emettre-c ou la compilation SIA2")
	}
	const cc = "/usr/bin/cc"
	if st, e := os.Stat(cc); e != nil || !st.Mode().IsRegular() {
		return fmt.Errorf("compilateur C système /usr/bin/cc absent. Utilisez emettre-c ou la compilation SIA2")
	}
	ctx, annuler := context.WithTimeout(context.Background(), 45*time.Second)
	defer annuler()
	cmd := exec.CommandContext(ctx, cc, "-std=c11", "-O2", "-fno-ident", "-o", "calcul", "calcul.c")
	cmd.Dir = dir
	cmd.Env = []string{"PATH=/usr/bin:/bin", "LC_ALL=C", "TMPDIR=" + dir, "SOURCE_DATE_EPOCH=0"}
	cmd.WaitDelay = 2 * time.Second
	if err := cmd.Run(); err != nil {
		if ctx.Err() != nil {
			return fmt.Errorf("construction native interrompue après 45 secondes")
		}
		return fmt.Errorf("échec de /usr/bin/cc. Vérifiez les outils de développement (Clang ou GCC avec entiers sur 128 bits) ou utilisez emettre-c pour examiner le source")
	}
	bin := filepath.Join(dir, "calcul")
	if err := os.Chmod(bin, 0700); err != nil {
		return err
	}
	return os.Link(bin, sortie)
}
