/** The four coordinates belong to the schematic game city, not the street-atlas artwork. */
export const shiomi = {
  id: 'shiomi-beach', name: '潮见湾沙滩', sub: '东京湾岸 · 白帆栈道',
  description: '沿白帆栈道下到弧形沙湾。左边的球网绷在木桩之间，贝壳藏在退潮线，条纹伞旁留着一张空躺椅。',
  x: 325, z: 222, minX: 316, maxX: 337, minZ: 213, maxZ: 233,
} as const;

export const beachActivities = [
  { id: 'shiomi-volley', label: '打一局沙滩排球',
    description: '在球网边租一只排球，练一组抛球、垫球和扣球。', completionDescription: '把最后一球扣过白网，拍掉手臂上的沙粒，把球送回器材架。',
    minutes: 30, price: 300, effects: { energy: -8, morale: 10, stress: -7 } },
  { id: 'shiomi-shells', label: '在退潮线上拾贝',
    description: '沿退潮线散步，捡几枚藏在湿沙里的贝壳。', completionDescription: '三枚贝壳在潮线上摆成一排，留下小小的海岸展。',
    minutes: 20, price: 0, effects: { energy: -2, morale: 7, stress: -6 } },
  { id: 'shiomi-chair', label: '在遮阳伞下听潮',
    description: '在遮阳伞下躺一会儿，听听潮声。', completionDescription: '在条纹伞下躺了片刻，浪声一阵阵越过椅背。',
    minutes: 15, price: 0, effects: { energy: 4, stress: -6 } },
] as const;
