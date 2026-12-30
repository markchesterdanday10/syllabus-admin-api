import { isIPv4, isIPv6 } from 'node:net';

/**
 * The network an address belongs to, for counting attempts. One IPv6 connection gets a whole /64
 * block and could use a new address for every attempt, so only the block counts.
 */
export function networkOf(address = 'unknown'): string {
  const plain = address.replace(/^::ffff:(?=\d+\.)/i, '');
  if (isIPv4(plain) || !isIPv6(plain)) {
    return plain;
  }
  const [head = '', tail] = (plain.split('%')[0] ?? '').toLowerCase().split('::');
  const start = head === '' ? [] : head.split(':');
  const end = tail === undefined || tail === '' ? [] : tail.split(':');
  const skipped = tail === undefined ? 0 : 8 - start.length - end.length;
  const groups = [...start, ...Array<string>(Math.max(0, skipped)).fill('0'), ...end];
  const block = groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16));
  return `${block.join(':')}::/64`;
}
