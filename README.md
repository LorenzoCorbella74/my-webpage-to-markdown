# my-webpage-to-markdown

A Node.js CLI tool to convert web pages to Markdown using four different extraction pipelines. Useful for archiving, note-taking, or content repurposing.

## Pipelines

- **Pipeline A: Extractus + Turndown**  
  Uses [@extractus/article-extractor](https://www.npmjs.com/package/@extractus/article-extractor) to extract the main content and [Turndown](https://www.npmjs.com/package/turndown) to convert HTML to Markdown. Fast and works well for most static pages.

- **Pipeline B: Mercury + rehype-remark**  
  Uses [@postlight/parser](https://www.npmjs.com/package/@postlight/parser) (Mercury) for extraction, then processes the HTML with [rehype-remark](https://github.com/rehypejs/rehype-remark) and [remark-stringify](https://github.com/remarkjs/remark-stringify) for advanced Markdown conversion.

- **Pipeline C: Readability + Turndown**  
  Fetches the page, parses it with [@mozilla/readability](https://www.npmjs.com/package/@mozilla/readability) (the engine behind Firefox Reader View), and converts the result to Markdown with Turndown. Good for pages where Extractus/Mercury fail.

- **Pipeline D: Readability + Turndown + Puppeteer**  
  Uses [Puppeteer](https://pptr.dev/) to render dynamic (JavaScript-heavy) pages, then applies Readability and Turndown as in Pipeline C. Best for sites that require JavaScript to display content.

## Usage

```sh
npm start -- <url> [A|B|C|D]
```
- `<url>`: The web page to convert
- `[A|B|C|D]`: (Optional) Pipeline to use (default: A)

Example:
```sh
npm start -- https://example.com B
```

The output will be saved as `output-A.md`, `output-B.md`, etc.

---

**Note:** Some pipelines require additional dependencies (see `package.json`).
