// 可走路村莊（village-walk）的底圖與圖塊在背景算，主畫面不卡。收 {trees, heroLook}，回一連串 {key, w, h, data}，最後 {done}。
import { jobs } from './village-walk-jobs.js';

onmessage = ({ data }) => {
  try {
    for (const [key, img] of jobs(data)) postMessage({ key, w: img.w, h: img.h, data: img.data }, [img.data.buffer]);
    postMessage({ done: true });
  } catch (e) { postMessage({ error: String(e && e.stack || e) }); }
};
