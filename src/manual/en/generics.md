# Generics and interfaces

Two records with the same bytes can describe different assets. Start with a pair of values and follow the type through the interface and the generated artifact.

## A fixed pair {#fixed}

`fixed_value` constrains the type parameter. The result reuses the original field types in reverse order. To call this helper with an explicit type, write `swap::<u64>(pair)`.

~~~cellscript
module tutorial::pairs;

public struct Pair<T: fixed_value> {
    left: T,
    right: T,
}

public fn swap<T: fixed_value>(pair: Pair<T>) -> Pair<T> {
    new Pair<T> { left: pair.right, right: pair.left, }
}
~~~

## Handle both outcomes {#option}

Handle each variant in `match`. Use `require let` when one variant means failure and only the success payload is needed. In a loop, `break` exits and `continue` skips the rest of the current iteration. A finite work limit still applies.

~~~cellscript
public fn unwrap_or_zero(value: Option<u64>) -> u64 {
    match value {
        Option::Some(inner) => { inner },
        Option::None => { 0 },
    }
}
~~~

## Follow the declared type {#identity}

The compiler keeps the defining template and resolved arguments of a nested record. A qualified name and an alias can refer to one type. Two separately declared types stay distinct even when their fields line up. A phantom argument can distinguish assets without adding a byte to the stored value.

## Compare a public interface {#compare}

Save the interface of a known release first. Compare a candidate with that saved file and check signatures, the abilities required of generic arguments, layouts and the specialisations actually present.

```bash
cellc interface .
cellc interface . --json
cellc interface . --output target/current.interface.json
cellc interface-diff \
  --old target/released.interface.json \
  --new . \
  --json
```

## Check a schema change {#schema}

When a replacement uses `same except`, adding a field changes what the action must preserve. Generate a review plan with the real package directories and role names. Review every new field before accepting the change.

```bash
cellc schema-ack \
  --old ./token-v1 \
  --new ./token-v2 \
  --action transfer \
  --before token \
  --after next \
  --output target/token-schema-plan.json
```
