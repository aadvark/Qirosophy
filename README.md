<div align="center">

<img src="design/logo/qirosophy-app-icon.png" width="120" alt="Qirosophy logo: an open hand whose palm is the letter Q">

# Qirosophy

**Your palm, read four ways.**

[**Visit the landing page**](https://aadvark.github.io/Qirosophy/) · [**Launch the web app**](https://aadvark.github.io/Qirosophy/app/) · [**Download for Android**](https://aadvark.github.io/Qirosophy/qirosophy.apk)

<a href="https://aadvark.github.io/Qirosophy/"><img src="docs/img/share.jpg" width="720" alt="Qirosophy landing page: a white palm print on red with its main lines traced in gold"></a>

</div>

Photograph each palm, and Qirosophy turns it into a black and white print with the lines and marks emphasised. It then pieces the findings together into one reading, which you can save as an A4 PDF.

The app is standalone. It has no account, key or server, and your photos never leave your device.

## How it works

1. **Photograph both palms**, or choose two photos.
2. **Check the lines.** Qirosophy looks for the heart, head and life lines. You can redraw or remove them, and add other lines and marks you can see.
3. **Describe your hand**, if you like: palm shape, finger length and the fullest part of the palm.
4. **Read it.** The reading is put together on your device from prepared passages for each tradition.

Once the web app has loaded, it needs no connection. Opening or reloading it does.

## Android

[Download the APK](https://aadvark.github.io/Qirosophy/qirosophy.apk) (version 0.9.0, Android 10 or later). It is an early test build that has not been tried on a real phone yet. Android will ask you to allow installs from your browser. It needs no internet.

## The four ways

| Approach | What it brings |
| --- | --- |
| **Western chiromancy** | Modern palmistry, with lines and mounts named after classical planets |
| **Indian palmistry** | Hastarekha and Samudrika Shastra, from the Garuda Purana, the Brihat Samhita and related texts |
| **Chinese palmistry** | Shou Xiang (手相), from the Mayi Xiangfa (麻衣相法) |
| **Chirognomy and chiromancy** | The shape of the hand compared with its lines |

Each tradition keeps its own rule for which palm it reads:

| Tradition | Man | Woman |
| --- | --- | --- |
| Western | Both palms | Both palms |
| Indian | Right | Left |
| Chinese | Left | Right |

If you don't say which to use, you get the Western reading only.

## Run it on your computer

There is no build step. Serve the folder and open it in a browser:

```sh
git clone https://github.com/aadvark/Qirosophy.git
cd Qirosophy
python3 -m http.server 8000
```

- Web app: http://localhost:8000
- Landing page: http://localhost:8000/docs/ (its launch buttons work only on the published site)

## What is in the repo

| Path | What it holds |
| --- | --- |
| `index.html`, `style.css` | The web app's page and look |
| `app.js` | Capture, reading and palm map |
| `vision.js` | The black and white print |
| `trace.js` | Finding the heart, head and life lines |
| `lore.js` | What each tradition says about lines, mounts and marks |
| `reading.js` | Putting the reading together |
| `pdf.js`, `pdf-fonts.js`, `jspdf.umd.min.js` | The A4 PDF, its fonts and the library that writes it |
| `docs/` | The landing page and the Android download |
| `design/` | Logo, artwork, fonts, colours and type ([design values](design/DESIGN.md)) |
| `.github/workflows/pages.yml` | Publishes the landing page and the web app |

## Publishing

Every push to `main` publishes the site through GitHub Pages: `docs/` at the root and the web app under `/app/`. This needs one setting, once: **Settings → Pages → Source → GitHub Actions**.

---

Palmistry is folklore, not science. Enjoy a reading as reflection, not as prediction or advice.
