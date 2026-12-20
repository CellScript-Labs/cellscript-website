# Automate compiler checks

A useful correction loop starts with a file, a location and a diagnostic code. Keep the input fixed while you test a proposed change.

## Get structured diagnostics {#inspect}

Run the check in the package directory. Save the target profile and compiler identity with the result. Read the first actionable diagnostic before touching dependent errors. Look up the code the compiler actually returned.

~~~bash
cellc check --target-profile ckb --json
cellc explain E0014
cellc constraints . --target-profile ckb --json
~~~

## Try one correction {#example}

A call such as `difference(spent: a, received: b)` may have two correct labels in the wrong order. Read the declaration. If it takes `received` first, pass `difference(received: b, spent: a)`. Keep each value paired with the original meaning. Rerun the same check and test a case where the two numbers differ.

## Connect cellscript-mcp {#mcp}

The server invokes the project’s `cellc`. Use `cellscript_command_tree` to discover commands, `cellscript_check` and `cellscript_explain` to inspect errors, and the constraints, layout and protocol tools for follow-up. The default tools read project information. Publishing, signing and deployment require their own explicit workflows.

## Know when to stop {#stop}

Stop when the same diagnostic repeats without new evidence. Report the source span and the smallest reproducing change. A clean compiler run lets you proceed to [scenarios](/docs/artifacts/#scenarios). Keep its result separate from a signed transaction test.
