// 在背景算村莊的圖，算好一件傳一件。第一個訊息帶 input，之後只帶要的清單。
import { runner } from './village-walk-jobs.js';

let want;
onmessage = ({ data }) => {
  if (data.input) want = runner(data.input, m => postMessage(m));
  want(data.want);
};
