# Double Nine 99 Groundnut Oil

The website of Double Nine 99, a double-filtered groundnut oil made by Umiya Oil Mill in Amreli, Gujarat.

It is a 3D website that moves as you scroll: the farm, sorting, roasting, pressing, filtering and filling, then the packs, nutrition facts, recipes and an enquiry list that opens in WhatsApp. Phones and computers that cannot show 3D get still pictures instead.

It is plain HTML, CSS and JavaScript. There is nothing to install or build.

## See it on your computer

Opening `index.html` with a double-click shows only the still pictures, because browsers block 3D files that way. Start a small server in this folder instead:

```
python3 -m http.server 8000
```

Then open http://localhost:8000

## Put it online with GitHub Pages

1. In this repository, open **Settings**, then **Pages**.
2. Under **Branch**, choose `main` and `/ (root)`, then press **Save**.
3. After a minute or two the website is at https://99oils.com
   (the older address, https://tanaybhalodi.github.io/99/, forwards to it)

The `CNAME` file holds the domain name, so keep it in the repository. The domain's own
settings, at the company it was bought from, are four `A` records for `@`
(185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) and one `CNAME`
record that points `www` to `tanaybhalodi.github.io`.

## Which file does what

| File | What it holds |
| --- | --- |
| `index.html` | All the text, the layout and the glass style |
| `site.js` | Packs, recipes, the enquiry list and the WhatsApp message |
| `kit.js` | The 3D tools: light, metal, plastic, glass and oil |
| `story.js` | The mill scenes, from the farm to the filling line |
| `pour.js` | The 15 Kg tin that pours: its path, its cap and the falling stream |
| `oil.js` | The hot oil in the kadhai: waves, bubbles, drops and what is seen through it |
| `cook.js` | The bhajiya: batter, frying and the jharo |
| `world.js` | The opening scene, the packs and the camera's path |
| `models.json`, `digits.json` | The shapes of the packs and of the big 99 |
| `t-*.webp` | The labels on the 3D packs |
| `scene-*.webp` and the pack pictures | Still pictures for devices without 3D |

To change the WhatsApp number, search for `919099009983` in `index.html` and `site.js`.

## Credits

- 3D library: [three.js](https://threejs.org) 0.170, MIT licence.
- Fonts: Anek (Latin and Gujarati) and Shrikhand, SIL Open Font License 1.1.
- WhatsApp icon: [Simple Icons](https://simpleicons.org), CC0 1.0. WhatsApp is a trademark of WhatsApp LLC.
- The Double Nine 99 name, logo and labels belong to Umiya Oil Mill.
