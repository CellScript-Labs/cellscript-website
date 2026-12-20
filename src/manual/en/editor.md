# Editor and language server

When a file builds in a terminal but shows errors in VS Code, compare the compiler the editor starts with the one on your shell path.

## Pair the tools {#source-contract-pairing}

Run the two commands below in a terminal. The language server uses the same source contract during initialisation. Compare edition, source semantics, Unicode table and maximum file size. For this line the limits include Unicode 17.0.0 identifiers and 1,048,576 source bytes per file.

~~~bash
cellc --version
cellc language-contract --json
~~~

## Navigate an action {#lsp-capabilities}

Hover over a binding to see its role and type. Follow a field to its declaration or list references before renaming it. Signature help and parameter hints show the order of positional arguments. For a private call, completion can supply labels. Rename operates on resolved symbols, so preview cross-file edits before accepting them.

## Build the extension {#vs-code-extension}

From the repository root, initialise the editor submodule before packaging it. An empty directory usually means this step was missed. When configuring a different editor, start `cellc --lsp` over standard input and output.

~~~bash
git submodule update --init editors/vscode-cellscript
cd editors/vscode-cellscript
npm install
npm run validate
npm run package
~~~

## Format with the project compiler {#formatting}

Use `cellc fmt --check` first. Review the diff after `cellc fmt`, especially comments on multi-line expressions. `cellc doc --json` produces package documentation for another tool to read. The [browser editor](/docs/playground/) has a smaller set of navigation features and runs a separate compiler build.
