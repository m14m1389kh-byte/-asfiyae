// پس‌زمینه در رشته‌ی جدا رسم می‌شود تا رشته‌ی اصلی صفحه برای کار کاربر آزاد بماند
import { createNet, type NetMessage } from './net-core';

let net: ((message: NetMessage) => void) | undefined;
onmessage = (e: MessageEvent<NetMessage | { type: 'init'; layers: [OffscreenCanvas, OffscreenCanvas, OffscreenCanvas] }>) => {
  if (e.data.type === 'init') net = createNet(...e.data.layers);
  else net?.(e.data);
};
