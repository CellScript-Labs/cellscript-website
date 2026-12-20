# 把代币接入 Fiber

付款时，双方只给出数量就够了吗？先问这一句。发行时可以有严格的条件，平时转账却很简单。

## 选一种资产 {#assets}

[这七个示例](/fiber/#assets)都在 `examples/fiber` 里。增发和销毁各有条件，通道里的日常支付不用重新走发行流程。

| 文件 | 先问一句 |
| --- | --- |
| `ordinary_fungible.cell` | 哪位持有人或哪组签名人能增发或销毁？ |
| `fixed_supply.cell` | 首次发行能不能重复？ |
| `governed_supply_cap.cell` | 谁批准调整上限？ |
| `reserve_compliance.cell` | 新发的币要有多少储备？ |
| `wrapped_bridge.cell` | 哪条规则管存入和赎回？ |
| `multi_asset.cell` | 选哪一种币进通道？ |
| `type_id_upgradeable.cell` | 谁能替换 Type ID 指向的代码？ |

NFT 要逐件辨认，自动计息的余额会自己变化。还有些资产要隐藏金额，或每次转账都要查价格、调用外部合约、核验身份。这些都不在当前接入范围内。

## 先在本地检查 {#check}

在仓库根目录构建工具，先检查一种币。第二个例子里有多种币，要指明选 `FiberUsd`。这一步不会改节点配置。

~~~bash
cargo build --locked -p cellscript-fiber-adapter --bin cellscript-fiber
./target/debug/cellscript-fiber check examples/fiber/ordinary_fungible.cell
./target/debug/cellscript-fiber check examples/fiber/multi_asset.cell --asset FiberUsd
~~~

## 读懂兼容性报告 {#report}

对照两份 JSON。适配器为每种资产选出一条守恒规则和一个数量字段。试着去掉最后一条命令里的 `--asset FiberUsd` 再查一次。此时有两条合格的不变量，工具会停下来列出两者，让你明确选哪一种币。

| 字段 | 普通代币 | 选中的美元代币 |
| --- | --- | --- |
| `selected_type` | `FiberToken` | `FiberUsd` |
| `selected_invariant` | `quantity_conservation` | `usd_conservation` |
| `selected_field` | `quantity` | `quantity` |
| `amount_width_bytes` | 16 | 16 |
| `payload_required` | `false` | `false` |

在 `ordinary_fungible.cell` 里找到 `quantity_conservation`。它把整个 Type 组的数量加起来。普通转账时，8 和 5 可以变成 5 和 8，两边都是 13。把最后的 8 改成 9，就多出一枚。只核对总量还看不出这笔钱应该归谁。

在[支付动画](/fiber/)里，通道关闭前先发生了三次付款。Fiber 记录双方认可的余额分配。等链上资产 Cell 被花掉时，合约再核对整组数量。这份本地报告还看不出节点是否接收这枚币，也看不出通道里有多少钱可付。

## 通道里传什么 {#amount}

资产 Cell 只存一个 16 字节小端序 `u128`。没有增发或销毁权限的输入时，同一 Type 组的输入和输出都不能为空，合计数量必须相等。参数恰好 32 字节时，指向授权输入的 Lock 哈希。首字节为 `0x01`，后接 32 字节时，指向它的 Type 哈希。两种情况都要查长度和算术溢出。

其他状态和发行规则放到单独的 Cell 里。平时付款不能要求额外动作参数、指定的配套 Cell 或固定输出位置。

## 对照链上的资产 {#enable}

用 `check` 的 `--output` 和 `--artifact-output` 保存描述文件和 ELF。在本地链上部署刚生成的程序，记录依赖，再发行测试资产。准备创世块哈希、部署清单和未花费的资产位置。下面的自动接受额度仅用于这个测试。

`enable` 会核对链上的代码、依赖和实际资产。用 `configure` 也能生成同样的配置，无需访问 Fiber。打开输出目录，查看 `compatibility.json`、`udt-config.json`、`fiber-udt-overlay.yml` 和 `registration.json`。

~~~bash
./target/debug/cellscript-fiber enable examples/fiber/ordinary_fungible.cell \
  --auto-accept 100000000 --ckb-revision "$GENESIS_HASH" \
  --deployment-manifest "$DEPLOYMENT" --asset-cell "$ASSET_OUTPOINT"
~~~

## 确认节点已经认得这枚币 {#node}

把 `REPORT` 设为刚生成的 `compatibility.json` 路径。先另存一份配置。这个操作会整体替换 `ckb.udt_whitelist`，要核对清单里每一种币。确认后装入新配置，重启本地测试节点，再执行第二条命令。`doctor` 通过可信的本机接口核对节点实际配置和签过名的网络公告。

~~~bash
./target/debug/cellscript-fiber materialize-config fnn.yml "$REPORT" --output fnn.test.yml
./target/debug/cellscript-fiber doctor "$REPORT" --fiber-rpc http://127.0.0.1:8227
~~~

## 从付款一直查到关通道 {#accept}

试一笔直付、一笔经中间节点转付，再试双方一起关通道，以及还有一笔付款待处理时单方关闭。核对瞭望塔的处理结果和最终钱包到账。把生成的测试矩阵交给 `accept`，同时提供 `--compatibility-report`、`--registration-report`、`--topology-report` 和 `--evidence-root`。光看到本机公告，还不知道钱有没有到。接着可以[看两条通道如何换币](/docs/fiber-exchange/)。
