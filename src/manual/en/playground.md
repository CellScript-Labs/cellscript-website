# Read the Playground

Open the pool example. You can move from a trade to the token it spends without losing your place in the source.

## Trace a token across files {#flow}

1. Open the [AMM workspace](/playground/?example=amm). The file list includes `amm_pool.cell` and its dependency `token.cell`.
2. In **CellFlow**, select a symbol on a row. Follow a `Token` parameter into the type and jump to its declaration.
3. Return to `amm_pool.cell`. Reading another file leaves the entry alone. Use the flag to change the entry deliberately.

## Read the three views {#views}

**CellFlow** follows input and output roles. **Actions** gives the entry names and parameters. **Types** shows the declarations behind those parameters. Use the filter to find `consume`, inspect a match and press Escape to dismiss the detail. On a phone, switch between source, output and details.

## Work through a diagnostic {#edit}

Try [three common mistakes](/docs/diagnostics/). Start by removing a required semicolon and wait for the diagnostic. Follow the location back to the line, restore the punctuation and press Ctrl+Enter or ⌘+Enter. Long declarations can wrap without inserting a line break in the file. Drag the divider or focus it and use the arrow keys to give the code more room.

## Keep a copy {#workspace}

Create a file or import a workspace. Before switching browsers, export the workspace and keep the dependencies with the entry. A local draft can disappear when the browser clears site storage. A link to an example opens the example, not your private edits.

## What a successful compile means {#limits}

The in-browser compiler returns `cellscript-browser-summary-v1` with types, actions and a limited runtime summary. It does not produce an ELF or run a transaction. For machine code, verification records and VM scenarios, continue with [a native build](/docs/artifacts/).
