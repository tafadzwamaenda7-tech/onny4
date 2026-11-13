import { describe, expect, it } from 'vitest';
import { assistantReply, findDestination, sampleTrips, tripCsv, tripSummary, tripsForPeriod } from '@/lib/driver-sample';
describe('Sample activity',()=>{
 it('totals the selected records',()=>{expect(tripSummary(tripsForPeriod('Today')).fare).toBe(0);expect(tripSummary(tripsForPeriod('Yesterday')).fare).toBe(19.5);expect(tripSummary(sampleTrips).count).toBe(3);});
 it('exports the selected records',()=>{expect(tripCsv(tripsForPeriod('Today')).split('\n')).toHaveLength(1);expect(tripCsv(sampleTrips)).toContain('TD-1043,Avondale,Borrowdale,16:42,8.2,6.50,Wallet');});
 it('resolves only supported destinations',()=>{expect(findDestination(' borrowdale ')?.distance).toBe(12.8);expect(findDestination('Unknown')).toBeUndefined();expect(findDestination('Eastlea')?.path).not.toBe(findDestination('Avondale')?.path);});
 it('uses actual availability in assistant answers',()=>{expect(assistantReply('status','Tafadzwa',true)).toContain('is online');expect(assistantReply('status','Tafadzwa',false)).toContain('is offline');});
});
