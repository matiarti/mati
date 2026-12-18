# Codrops Ink Shader (embed)

Vendored production build of [propagande-studio/Codrops-Ink-Shader](https://github.com/propagande-studio/Codrops-Ink-Shader) (MIT).

Used as a decorative WebGPU background behind the Finbold search bento on `case-studies/finbold.html` via `embed.html`.

- `embed.css` hides the Codrops frame, graph, labels, and controls.
- The production bundle is patched so `zoomed` starts as `finalShader` (fullscreen final stage only, same as “Final Shader” in the [Tympanus demo](https://tympanus.net/Demos/InkShader/)).

Rebuild from upstream:

```bash
git clone https://github.com/propagande-studio/Codrops-Ink-Shader.git
cd Codrops-Ink-Shader && npm install && npm run build
cp dist/assets/* /path/to/portfolio-template/vendor/codrops-ink-shader/assets/
# Update script tags in embed.html if hashed filenames change
# Re-apply patch in assets/index-*.js: this.zoomed=od(null) → this.zoomed=od("finalShader")
```

Requires a browser with WebGPU (Chrome, Edge, Safari 26+).