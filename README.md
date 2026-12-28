# Johnson Mwakazi

A voxel night desk in Nairobi fills the screen. Hover over an object (tap it on a phone) to see where it
leads, and click it to open that page in a pixel-art panel over the scene.

Built on [Takuya Matsuyama's website](https://www.craftz.dog/). I replaced the scene and content with my own Nairobi desk diorama, built with a team of AI agents that I orchestrated and reviewed.:

## Stack

- [Waku](https://waku.gg/) - A minimal React framework with React Server Components, built on Vite
- [Three.js](https://threejs.org/) with [React Three Fiber](https://r3f.docs.pmnd.rs/) - Renders the diorama with WebGPU (WebGL as a fallback)
- [Tailwind CSS](https://tailwindcss.com/) - Styles
- [MDX](https://mdxjs.com/) - Page and Works content
- [Vite+](https://viteplus.dev/) - Formatting, linting, type checking and tests (`vp`)

## Getting started

```sh
vp install
vp run dev     # http://localhost:3001
```

| Command                 | What it does                                                         |
| ----------------------- | -------------------------------------------------------------------- |
| `vp check`              | Format, lint and type check                                          |
| `vp test`               | Run the unit tests                                                   |
| `vp run build`          | Build the static site                                                |
| `vp run capture:stills` | Capture the social card and the fallback still from the running site |

## License

The source is forked from [craftzdog-homepage](https://github.com/craftzdog/craftzdog-homepage). Credit Takuya Matsuyama with a link to https://www.craftz.dog/. Do not reuse his 3D diorama, voxel dog, or the images rendered from them.

See [LICENSE](./LICENSE).
