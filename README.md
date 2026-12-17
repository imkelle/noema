# NOEMA

A visual notebook for ideas that belong together. Write a memory, link it to another and explore the connections on a map.

**[Live Demo](https://imkelle.github.io/noema/)** · No sign-in required. Changes stay in your browser. Use sample data for the demo.

[![NOEMA memory map with ten sample notes and a panel showing four linked memories](assets/preview.jpg)](https://imkelle.github.io/noema/)

## Explore the map

- Select **Memory atlas** and follow a linked note. Links work in both directions.
- Drag the background to pan. Scroll or use the zoom controls to move closer.
- Switch to **Library** to scan notes as cards. Search looks at the title, text and category.
- Choose **New memory** and tick the notes you want to connect. Edit a memory to change its links or delete it.

## Run locally

Download and extract the repository. In its root folder, run the following command with Python 3 installed.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Open [localhost:8080](http://localhost:8080). Alternatively, open `index.html` with Live Server in VS Code. No build step or API key is required.

## How it works

The app stores each memory as a record with an ID and a list of linked IDs. Editing a record updates both sides of each connection. [The map renderer](scripts/app.js) places clickable HTML buttons over a canvas and draws one curve per pair. The smaller points around each note are decorative.

The [storage helpers](scripts/base.js) save the collection as JSON in local storage. [The styles](styles/) control the map, card layout and detail panel.

## Data and backups

Data stays in the current browser profile at the same site address. It is unencrypted and may be lost when site data is cleared. Use the database button to remove samples or export a private backup. Restoring a backup replaces the current collection.
