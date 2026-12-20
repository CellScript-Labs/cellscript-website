# CKB glossary

A transfer gives you a way to read a transaction. Find the Cell being spent, the script that allows the spend and the new Cell that belongs to the recipient.

## Cell, input, output and capacity {#cell}

- A **Cell** holds capacity, a Lock, optional Type and data. A live Cell is available to spend. An **OutPoint** gives the transaction hash and output index that identify it.
- An **input** spends a live Cell. An **output** creates a new one. A change of owner consumes one and creates another. See the [CKB Cell Model](https://docs.nervos.org/docs/ckb-fundamentals/cell-model).
- **Capacity** is measured in shannons and covers the space occupied by the Cell. The token amount in the data is a separate quantity. See [resources](/docs/resources/).

## Lock, Type and identity {#scripts}

- A **Lock Script** checks permission to spend. A **Lock group** contains inputs with the same complete Lock.
- A **Type Script** can enforce rules such as token conservation across matching inputs and outputs. The complete Script includes code hash, hash type and **args**.
- **TYPE_ID** can give a Cell a continuing identity as it is replaced. An **identity policy** names the business object that must continue. Preserving the Type alone need not preserve every business field.
- A builder can supply ordered byte fragments in `args_parts`. Choose one representation for the argument bytes. See [target profiles](/docs/targets/).

## Witnesses and dependencies {#evidence}

A **witness** supplies bytes such as a signature or action arguments. **Sighash** describes the digest covered by a signature. Verify which transaction and witness fields contribute to it.

A **CellDep** references a Cell without spending it. A **DepGroup** points to a list of dependencies. A **HeaderDep** references a block header. A **scan selector** records how a builder chose a live Cell. Match that evidence to the actual input and check its current status. See [transaction data](/docs/transaction-data/).

## Read a build record {#build}

**ProofPlan** lists the obligations of an entry. **TemplateLayout** describes field placement. **ProtocolGraph** connects actions, flows and evidence. A **compile receipt** binds the source and generated records to an artifact. Even a signed receipt cannot tell you if an input has been spent since the build. See [verification](/docs/verification/).
