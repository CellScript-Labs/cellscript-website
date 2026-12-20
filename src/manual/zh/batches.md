# 逐笔核对一批 Cell

卖家用 5 枚银币换 12 枚蓝币。两种币的总数都对，卖家却一枚也没收到。问题出在哪儿？只要钱还在这笔交易里，算总数就看不出谁拿错了钱。

## 追踪 7 号订单 {#pairs}

打开 `examples/language/batches/mixed_settlement.cell`。每张订单为每种币分配两个余额编号。订单号乘二得到支出编号，再加一得到收入编号。7 号订单用 14 和 15，**每种币各用一对**。

| 币种 | 14 号付出 | 15 号收到 |
| --- | --- | --- |
| 银币 | 卖家付 5 枚 | 买家收 5 枚 |
| 蓝币 | 买家付 12 枚 | 卖家收 12 枚 |

试着把蓝币的收款人换成第三个人。蓝币总量没变，`transfer_leg` 核对持有人时却能发现问题。这个例子要求全额成交。[部分成交](/docs/finance/#orders)还要处理余单。

## 把每一对都找全 {#roles}

`cell_roles Settlement` 按脚本身份选出订单、银币余额和蓝币余额，再按 `id` 给每项输入找后继。哪怕两笔的金额一样，也不会串单。示例一次接一到六单。接满时，六张订单加上两种币各十二项余额，输入、输出两边各选中三十项。每边最多扫描三十二项。

订单的 Type 核对成交条件。两种币各自的 Type 还要核对总量。`observe` 让订单代码能看见余额，花钱仍要经过各持有人的 Lock。

## 找出重复编号 {#totals}

在 `multi_asset_transfer.cell` 里，局部 `Map` 按币种分别累加。输入和输出各用一个集合查重。一个序号可以在两边各出现一次，同一边出现两次就会失败。每笔数量都必须大于零。

动作按实际条数预留空间，每边最多三十二条。最多把三十二个 `u64` 加起来，`u128` 装得下。动作结束后，这几本临时账就用完了。

## 给多份文档各添一条记录 {#history}

`nested_migration.cell` 选一个登记簿和最多八份文档。见证带来一条说明。每份文档都要原样保留之前的消息，在末尾添上这条说明，并和登记簿一起把修订号加一。已经存了八条消息的文档没有空位了。消息条数、单条字节数和编码后的总大小各有上限。

`record_migration.cell` 给每条消息加上修订号。试着保留文字、重复使用一个修订号。修订号必须从正数开始，之后每一个都得比上一个大。历史记录变长还要检查 Cell 的容量是否够用。

## 构建四个示例 {#verify}

按照[第一次构建](/docs/start/)准备好编译器后，在仓库根目录用 Bash 执行。示例里的脚本哈希用来区分角色。每份报告检查一份程序和对应的源码。对照 `structural_verification` 和 `chain_evidence`，就能分清程序检查结果和链上执行记录。

~~~bash
(
  set -e
  out=$(mktemp -d)
  for pair in mixed_settlement:settle multi_asset_transfer:transfer \
              nested_migration:migrate record_migration:migrate; do
    name=${pair%:*}
    action=${pair#*:}
    cellc "examples/language/batches/$name.cell" --entry-action "$action" \
      --target riscv64-elf --target-profile ckb -o "$out/$name.elf"
    cellc verify-artifact "$out/$name.elf" --verify-sources --json > "$out/$name.json"
  done
  echo "$out"
)
~~~
