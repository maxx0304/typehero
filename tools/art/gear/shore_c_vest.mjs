/* shore_c_vest 沙灘殼甲（老師 2026-12-30 選這版造型）：由自家概念圖經 from-image.py 轉成格子（一個字＝一格）。小修直接改 rows；要換造型就重生概念圖。 */
export const key = 'shore_c_vest';
export const pal = { A: '#ded2bb', B: '#d7bb95', C: '#d0a87a', D: '#d48b64', E: '#7193be', F: '#cf674c', G: '#5879a6', H: '#b64e3a', I: '#7e482a', J: '#38588b', K: '#2d3f5d', L: '#08060c', M: '#010101' };
export const rows = [
  '..........................................',
  '.........LLL..LLLLLLLLLLLLLL..LLL.........',
  '......LLLFFFLLJMMMMMMMMMMMMJLLFFFLLL......',
  '.....LDDDHFMLKJMMMMMMMMMMMMJKLMFHDDDL.....',
  '....LDDDDHFMKKGMMMMMMMMMMMMGKKMFHDDDDL....',
  '...LDDADDFFFKKKKGMMMMMMMMGKKKKFFFDDADDL...',
  '...LDDDDFFHFKKKKKKGEEEEGKKKKKKFHFFDDDDDL..',
  '..LFFFFFFHHFKKGGKKKKKKKKKKGGKKFHHFFFDFFL..',
  '..LHFFFHHHFMKGGGGGGGGGGGGGGGJKMFHHHFFFHL..',
  '.LHHHHHHHHFKJGGGGGGGGGGGGGGGGJMHFHHHHHHHL.',
  '.LHHHFFHHFMKJGGGGGGGGGGGGGGGGJKMFHHFFHHHL.',
  'LHHHHFFFHMKJGGGGGGGGGGGGGGGGGGJKMHFFFHHHHL',
  'LHHFLMFFFMKJJGGGGGGGGGGGGGGGGJJKMFFFMLHHHL',
  'LFFLLFFLMMJJJJGGGGGGGGGGGGGGJJJJMMLFFLLHHL',
  '.LL..LL.LKMJJJJJGGGGGGGGGGJJJJJMKL.LL..LL.',
  '........LKMMJJJJJJGGGGGGJJJJJJMMKL........',
  '........LIIMMJJJJJJJGGJJJJJJJMMIIL........',
  '........LIMMMGGJJJJJJJJJJJJGJMMMIL........',
  '........LMMMKMGJJJJJJJJJJJJGMKMMML........',
  '.........LMIKMGJJJJJJJJJJJJGMKIML.........',
  '........LIIMMMGGMGJJJJJJGMGGMMMIIL........',
  '.........LMMKMGMKMGJJJJGMKMGMKMML.........',
  '.........LMKKMMMKMGJMMJGMKKMMKKML.........',
  '.........LDMMKKKKKMMAAMMKKKKKMMDL.........',
  '.........LMCHCMMMMCCAACCMMMMCHDDL.........',
  '..........LMMIHCCIBCAACBICCHDDML..........',
  '...........LKMMMMMBCCCCBMMMMMKL...........',
  '............LLKKKKLMCCMLKKKKLL............',
  '..............LLLL.LCCL.LLLL..............',
  '....................LL....................'
];
export const draw = () => ({ toRows: () => rows });
