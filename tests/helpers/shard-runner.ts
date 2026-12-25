// CI でテストを複数ジョブに分ける (TEST_SHARD=2/4 なら 4 分割の 2 番目)。
// Vitest の --shard はファイル単位でしか分けないので、生成の重いテストが集まった 1 ファイルが
// そのまま全体の下限になる。ここでは全ファイルを読み込み、テスト 1 件ずつ順番に割り振る。
import type { RunnerTask, RunnerTestFile } from "vitest";
import { VitestTestRunner } from "vitest/runners";

/** ファイル内で index 番目のテストを受け持つジョブ (0 始まり) */
export function shardOf(index: number, count: number): number {
  // 1 周ごとに 1 つずらす。プリセットごとに同じ並びでテストを作るファイルが多く、
  // 単純な剰余だと「重い種類のテスト」が同じジョブに集まる
  return (index + Math.floor(index / count)) % count;
}

/** 書式を誤ると黙ってテストが抜けるので、例外にする */
export function parseShard(value: string): { shard: number; count: number } {
  const m = /^([1-9]\d*)\/([1-9]\d*)$/.exec(value);
  if (!m || Number(m[1]) > Number(m[2])) throw new Error(`TEST_SHARD の書式が不正: "${value}"`);
  return { shard: Number(m[1]) - 1, count: Number(m[2]) };
}

export default class ShardRunner extends VitestTestRunner {
  onCollected(files: RunnerTestFile[]) {
    const { shard, count } = parseShard(process.env.TEST_SHARD ?? "");
    for (const file of files) {
      let index = 0;
      const visit = (task: RunnerTask) => {
        if (task.type === "suite") task.tasks.forEach(visit);
        else if (shardOf(index++, count) !== shard && task.mode === "run") task.mode = "skip";
      };
      file.tasks.forEach(visit);
    }
  }
}
