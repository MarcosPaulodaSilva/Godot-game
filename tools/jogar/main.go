// Jogar Projeto R: abre o jogo numa janela própria.
//
// O executável fica na raiz de "Projeto R Motor". Ele mantém uma cópia própria do
// main do GitHub em local-artifacts/jogo (um worktree do mesmo repositório) e serve o
// jogo dali. Ao abrir, e a cada poucos minutos, ele atualiza essa cópia; a pasta de
// trabalho do Codex e do Claude nunca é tocada. Sem Git ou sem acesso ao GitHub na
// primeira vez, serve os arquivos da própria pasta. Os saves ficam em
// %APPDATA%\Projeto R\saves.
package main

import (
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
)

//go:embed index.html
var page []byte

const (
	address        = "127.0.0.1:47615"
	updateInterval = 3 * time.Minute
	watchInterval  = 1500 * time.Millisecond
	idleLimit      = 45 * time.Second
)

var saveKey = regexp.MustCompile(`^[a-z0-9-]+$`)

type state struct {
	mu        sync.Mutex
	root      string
	game      string
	source    string
	saves     string
	version   int
	commit    string
	subject   string
	update    string
	ready     bool
	lastBeat  time.Time
	listeners map[chan string]bool
}

func main() {
	data := dataDir()
	_ = os.MkdirAll(data, 0o755)
	root, err := findRoot()
	if err != nil {
		fail("Não encontrei a pasta do jogo.\n\nColoque \"Jogar Projeto R.exe\" dentro da pasta \"Projeto R Motor\", ao lado de motor\\.")
		return
	}
	_ = os.MkdirAll(filepath.Join(root, "local-artifacts"), 0o755)
	if f, err := os.OpenFile(filepath.Join(root, "local-artifacts", "jogar.log"), os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o644); err == nil {
		log.SetOutput(f)
		defer f.Close()
	}
	url := "http://" + address + "/"
	listener, err := net.Listen("tcp", address)
	if err != nil {
		// Another copy is already serving the game: just open one more window on it.
		if ours(url) {
			openWindow(url, data)
			return
		}
		fail("A porta 47615 está ocupada por outro programa.\n\n" + err.Error())
		return
	}
	s := &state{root: root, game: root, source: "pasta local", saves: filepath.Join(appDir(), "saves"),
		listeners: map[chan string]bool{}, lastBeat: time.Now()}
	_ = os.MkdirAll(s.saves, 0o755)

	mux := http.NewServeMux()
	mux.HandleFunc("/", s.index)
	mux.Handle("/motor/", http.StripPrefix("/motor/", noCache(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		s.mu.Lock()
		dir := filepath.Join(s.game, "motor")
		s.mu.Unlock()
		http.FileServer(http.Dir(dir)).ServeHTTP(w, r)
	}))))
	mux.HandleFunc("/api/ping", s.ping)
	mux.HandleFunc("/api/status", s.status)
	mux.HandleFunc("/api/events", s.events)
	mux.HandleFunc("/api/saves", s.allSaves)
	mux.HandleFunc("/api/saves/", s.oneSave)
	server := &http.Server{Handler: mux}
	go func() { _ = server.Serve(listener) }()
	log.Printf("servindo %s a partir de %s", url, root)

	openWindow(url, data)
	// The window waits on "ready" while the first update from GitHub runs.
	go func() {
		s.pull()
		s.readCommit()
		s.mu.Lock()
		s.ready = true
		s.mu.Unlock()
		go s.watch()
		go s.updates()
	}()
	// The server lives while a window sends its heartbeat.
	for {
		time.Sleep(5 * time.Second)
		s.mu.Lock()
		idle := time.Since(s.lastBeat)
		s.mu.Unlock()
		if idle > idleLimit {
			log.Print("nenhuma janela aberta; encerrando")
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
			_ = server.Shutdown(ctx)
			cancel()
			return
		}
	}
}

func appDir() string {
	dir, err := os.UserConfigDir()
	if err != nil {
		dir = os.TempDir()
	}
	return filepath.Join(dir, "Projeto R")
}

func dataDir() string {
	dir, err := os.UserCacheDir()
	if err != nil {
		dir = os.TempDir()
	}
	return filepath.Join(dir, "Projeto R", "janela")
}

// The executable sits in "Projeto R Motor". It also works one level above it or inside tools\jogar.
func findRoot() (string, error) {
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	dir := filepath.Dir(exe)
	candidates := []string{dir, filepath.Join(dir, "Projeto R Motor"), filepath.Dir(dir), filepath.Dir(filepath.Dir(dir))}
	if wd, err := os.Getwd(); err == nil {
		candidates = append(candidates, wd)
	}
	for _, c := range candidates {
		if _, err := os.Stat(filepath.Join(c, "motor", "game", "runtime.js")); err == nil {
			return c, nil
		}
	}
	return "", errors.New("motor/game/runtime.js não encontrado")
}

func ours(url string) bool {
	client := http.Client{Timeout: 2 * time.Second}
	res, err := client.Get(url + "api/ping")
	if err != nil {
		return false
	}
	defer res.Body.Close()
	body, _ := io.ReadAll(res.Body)
	return strings.TrimSpace(string(body)) == "projeto-r"
}

func noCache(h http.Handler) http.Handler {
	_ = mime.AddExtensionType(".js", "text/javascript")
	_ = mime.AddExtensionType(".mjs", "text/javascript")
	_ = mime.AddExtensionType(".json", "application/json")
	_ = mime.AddExtensionType(".ogg", "audio/ogg")
	_ = mime.AddExtensionType(".wav", "audio/wav")
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		h.ServeHTTP(w, r)
	})
}

func (s *state) index(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path == "/favicon.ico" {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	if r.URL.Path != "/" {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	_, _ = w.Write(page)
}

func (s *state) ping(w http.ResponseWriter, r *http.Request) {
	s.mu.Lock()
	s.lastBeat = time.Now()
	s.mu.Unlock()
	_, _ = io.WriteString(w, "projeto-r")
}

func (s *state) snapshot() map[string]any {
	s.mu.Lock()
	defer s.mu.Unlock()
	return map[string]any{"version": s.version, "commit": s.commit, "subject": s.subject, "update": s.update,
		"ready": s.ready, "source": s.source}
}

// The window asks for the status while the first update runs, so that also counts as a heartbeat:
// a slow download from GitHub must not shut the server down under an open window.
func (s *state) status(w http.ResponseWriter, r *http.Request) {
	s.mu.Lock()
	s.lastBeat = time.Now()
	s.mu.Unlock()
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(s.snapshot())
}

// Server-sent events: the page shows a notice when files in motor/ change.
func (s *state) events(w http.ResponseWriter, r *http.Request) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "sem streaming", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-store")
	ch := make(chan string, 4)
	s.mu.Lock()
	s.listeners[ch] = true
	s.mu.Unlock()
	defer func() {
		s.mu.Lock()
		delete(s.listeners, ch)
		s.mu.Unlock()
	}()
	tick := time.NewTicker(20 * time.Second)
	defer tick.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case msg := <-ch:
			fmt.Fprintf(w, "data: %s\n\n", msg)
			flusher.Flush()
		case <-tick.C:
			fmt.Fprint(w, ": ativo\n\n")
			flusher.Flush()
		}
	}
}

func (s *state) broadcast() {
	msg, _ := json.Marshal(s.snapshot())
	s.mu.Lock()
	defer s.mu.Unlock()
	for ch := range s.listeners {
		select {
		case ch <- string(msg):
		default:
		}
	}
}

func (s *state) allSaves(w http.ResponseWriter, r *http.Request) {
	out := map[string]string{}
	entries, _ := os.ReadDir(s.saves)
	for _, e := range entries {
		name := e.Name()
		if !strings.HasSuffix(name, ".json") || !saveKey.MatchString(strings.TrimSuffix(name, ".json")) {
			continue
		}
		if data, err := os.ReadFile(filepath.Join(s.saves, name)); err == nil {
			out[strings.TrimSuffix(name, ".json")] = string(data)
		}
	}
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(out)
}

// One file per key, replaced only after the new copy is complete.
func (s *state) oneSave(w http.ResponseWriter, r *http.Request) {
	key := strings.TrimPrefix(r.URL.Path, "/api/saves/")
	if !saveKey.MatchString(key) {
		http.Error(w, "nome inválido", http.StatusBadRequest)
		return
	}
	target := filepath.Join(s.saves, key+".json")
	switch r.Method {
	case http.MethodPut:
		data, err := io.ReadAll(io.LimitReader(r.Body, 32<<20))
		if err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		_ = os.MkdirAll(s.saves, 0o755)
		tmp := target + ".tmp"
		if err := os.WriteFile(tmp, data, 0o644); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		if err := os.Rename(tmp, target); err != nil {
			_ = os.Remove(tmp)
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	case http.MethodDelete:
		_ = os.Remove(target)
		w.WriteHeader(http.StatusNoContent)
	default:
		http.Error(w, "método", http.StatusMethodNotAllowed)
	}
}

// Watch motor/ by polling: a change in size or date of any file bumps the version.
func (s *state) watch() {
	dir := func() string { s.mu.Lock(); defer s.mu.Unlock(); return filepath.Join(s.game, "motor") }
	last := signature(dir())
	for {
		time.Sleep(watchInterval)
		now := signature(dir())
		if now != last {
			last = now
			s.readCommit()
			s.mu.Lock()
			s.version++
			s.mu.Unlock()
			log.Print("arquivos do jogo mudaram")
			s.broadcast()
		}
	}
}

func signature(dir string) string {
	var count, size int64
	var newest time.Time
	_ = filepath.WalkDir(dir, func(path string, d os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			name := d.Name()
			if name == "node_modules" || name == "tests" || name == "bench" || name == "art-tools" {
				return filepath.SkipDir
			}
			return nil
		}
		if info, err := d.Info(); err == nil {
			count++
			size += info.Size()
			if info.ModTime().After(newest) {
				newest = info.ModTime()
			}
		}
		return nil
	})
	return fmt.Sprintf("%d:%d:%d", count, size, newest.UnixNano())
}

func (s *state) updates() {
	for {
		time.Sleep(updateInterval)
		s.pull()
	}
}

func gitPath() string {
	if p, err := exec.LookPath("git"); err == nil {
		return p
	}
	for _, p := range []string{`C:\Program Files\Git\cmd\git.exe`, `C:\Program Files (x86)\Git\cmd\git.exe`} {
		if _, err := os.Stat(p); err == nil {
			return p
		}
	}
	return ""
}

func (s *state) git(args ...string) (string, error) { return gitIn(s.root, args...) }

func gitIn(dir string, args ...string) (string, error) {
	git := gitPath()
	if git == "" {
		return "", errors.New("git não encontrado")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, git, append([]string{"-C", dir}, args...)...)
	quiet(cmd)
	hide(cmd)
	out, err := cmd.CombinedOutput()
	return strings.TrimSpace(string(out)), err
}

func (s *state) setUpdate(text string) {
	s.mu.Lock()
	s.update = text
	s.mu.Unlock()
	log.Print(text)
}

func (s *state) readCommit() {
	s.mu.Lock()
	dir := s.game
	s.mu.Unlock()
	if out, err := gitIn(dir, "log", "-1", "--format=%h%x09%s"); err == nil {
		parts := strings.SplitN(out, "\t", 2)
		s.mu.Lock()
		s.commit = parts[0]
		if len(parts) > 1 {
			s.subject = parts[1]
		}
		s.mu.Unlock()
	}
}

// The game plays the main branch of GitHub from its own worktree in local-artifacts/jogo.
// That copy belongs to the launcher, so updating it can never touch work in progress
// in the shared folder.
func (s *state) pull() {
	if _, err := os.Stat(filepath.Join(s.root, ".git")); err != nil || gitPath() == "" {
		s.setUpdate("Sem Git: o jogo usa os arquivos da pasta.")
		return
	}
	game := filepath.Join(s.root, "local-artifacts", "jogo")
	_, fetchErr := s.git("fetch", "--quiet", "origin", "main")
	if _, err := os.Stat(filepath.Join(game, ".git")); err != nil {
		if fetchErr != nil {
			s.setUpdate("Sem acesso ao GitHub: o jogo usa os arquivos da pasta.")
			return
		}
		_, _ = s.git("worktree", "prune")
		if out, err := s.git("worktree", "add", "--detach", "--force", game, "origin/main"); err != nil {
			s.setUpdate("Não foi possível preparar a cópia do GitHub: " + out)
			return
		}
	} else if fetchErr == nil {
		if out, err := gitIn(game, "reset", "--hard", "--quiet", "origin/main"); err != nil {
			s.setUpdate("Não foi possível atualizar a cópia do GitHub: " + out)
		}
	}
	s.mu.Lock()
	changed := s.game != game
	s.game, s.source = game, "GitHub"
	s.mu.Unlock()
	s.readCommit()
	if fetchErr != nil {
		s.setUpdate("Sem acesso ao GitHub agora: o jogo usa a última versão baixada.")
	} else {
		s.setUpdate("Versão do GitHub em dia.")
	}
	if changed {
		log.Printf("servindo a cópia do GitHub em %s", game)
	}
}

// Git never stops to ask for a password: without access, the game keeps the local files.
func quiet(cmd *exec.Cmd) {
	cmd.Env = append(os.Environ(), "GIT_TERMINAL_PROMPT=0", "GCM_INTERACTIVE=never")
}

// Edge ships with Windows; Chrome works too. Both open the game as an app window.
func openWindow(url, data string) {
	local := os.Getenv("LOCALAPPDATA")
	browsers := []string{
		`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
		`C:\Program Files\Microsoft\Edge\Application\msedge.exe`,
		`C:\Program Files\Google\Chrome\Application\chrome.exe`,
		`C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`,
		filepath.Join(local, `Google\Chrome\Application\chrome.exe`),
	}
	for _, b := range browsers {
		if _, err := os.Stat(b); err != nil {
			continue
		}
		cmd := exec.Command(b, "--app="+url, "--user-data-dir="+data, "--window-size=1296,759",
			"--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required",
			"--disable-features=Translate")
		if err := cmd.Start(); err == nil {
			return
		}
	}
	openDefault(url)
}
