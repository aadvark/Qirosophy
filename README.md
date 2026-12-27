<img src="design/logo/qirosophy-app-icon.png" width="120" alt="Qirosophy logo: an open hand whose palm is the letter Q">

# Qirosophy

A palm reading app. Photograph each palm, and Qirosophy turns it into a black and white print with the lines and marks emphasised. It then reads the palm and pieces the findings together into one reading.

It draws on four approaches:

- **Western chiromancy**, or modern palmistry
- **Indian palmistry**, Hastarekha Shastra and Samudrika Shastra
- **Chinese palmistry**, Shou Xiang (手相)
- **Chirognomy against chiromancy**, the shape of the hand compared with its lines

## Run it

There is no build step. Serve the folder and open it in a browser:

```sh
python3 -m http.server 8000
```

Then visit http://localhost:8000. The palm prints and the palm map work in any modern browser. The written reading needs Claude, so it only works where the page runs on claude.ai.

## Files

| Path | What it holds |
| --- | --- |
| `index.html` | The page |
| `app.js` | Capture, reading and palm map |
| `vision.js` | The black and white print and line detection |
| `lore.js` | What each tradition says about lines, mounts and marks |
| `style.css` | Look and colours |
| `design/logo/` | Logo and app icon |
| `design/art/` | Sample palm print artwork |

Palmistry is folklore. Enjoy it as reflection, not prediction.
