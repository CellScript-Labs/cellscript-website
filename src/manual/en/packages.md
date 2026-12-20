# Packages and the CLI

Use a package when a contract has imports, more than one entry or a build you need to reproduce. Run the commands below in the package directory unless they create a new one.

## Create the package {#create-a-package}

Run `cellc new my_contract`, enter the directory and write `src/main.cell`. The manifest sets the edition and entry. Place additional modules under the declared source roots and import their symbols explicitly.

~~~toml
[package]
name = "my_contract"
version = "0.1.0"
edition = "2027"
entry = "src/main.cell"
~~~

## Pin the graph once {#lock}

Use `cellc lock` when you intend to resolve dependencies. Commit `Cell.lock` with the manifest. Lock format 5 binds each package name to one coordinate and records sources, manifest digests, compiler requirements, features, test roots and the selected chain identity. Conflicting coordinates need a dependency decision.

~~~bash
cellc lock
cellc check --frozen --offline --target-profile ckb
cellc build --frozen --offline --target riscv64-elf --target-profile ckb
~~~

## Check a whole workspace {#workspace}

`--locked` keeps the chosen versions. `--frozen` also forbids network access and lockfile writes. Populate local dependencies before going offline. To find why a module was selected, inspect the resolver graph and then the build units for the target.

~~~bash
cellc check --workspace --frozen --offline
cellc resolve-graph . --offline --json
cellc build-plan . --target riscv64-elf --target-profile ckb --offline --json
~~~

## Review an upgrade before applying it {#upgrade}

Create a plan before changing the lock. Review changed nodes, reverse dependencies, public interfaces, schemas and storage layouts. Use `cellc update --apply-plan target/upgrade-plan.json` only for the reviewed plan. Regenerate it if its inputs change.

~~~bash
cellc update-plan . --offline --output target/upgrade-plan.json
~~~

## Keep diagnostics readable {#diagnostics}

Start with the first file, line and column. Use `--json` for automatic processing. `cellc fmt --check` reports formatting differences without writing. `cellc fmt` preserves comments and checks the parsed structure before replacing each file.

~~~bash
cellc fmt --check
cellc check --all-targets --json
cellc doc
~~~
