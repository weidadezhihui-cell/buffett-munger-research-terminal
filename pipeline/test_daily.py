import unittest
from update_daily import normalize, annual_rows, choose

def row(value, end='2025-12-31', start='2025-01-01', **extra):
    r={'val':value,'end':end,'filed':'2026-03-01','form':'10-K','accn':'0000001234-26-000001'}
    if start is not None:r['start']=start
    r.update(extra); return r
class DailyTests(unittest.TestCase):
    def test_missing_not_zero(self):
        self.assertEqual(normalize({'facts':{}},1234)['metrics'],{})
    def test_annual_and_yoy(self):
        rev=[row(100),row(80,'2024-12-31','2024-01-01',filed='2025-03-01'),row(999,'2026-03-31','2026-01-01',form='10-Q',filed='2026-05-01')]
        data={'facts':{'us-gaap':{'Revenues':{'units':{'USD':rev}}}}}
        result=normalize(data,1234); self.assertEqual(result['annual_period'],'2025-12-31'); self.assertEqual(result['metrics']['revenue']['change_pct'],25); self.assertNotIn('net_income',result['metrics'])
    def test_conflict(self):
        facts={'us-gaap':{'Revenues':{'units':{'USD':[row(100),row(99)]}}}}
        self.assertIsNone(choose(list(annual_rows(facts,['Revenues'],'flow'))))
    def test_balance_sheet(self):
        tags={'Revenues':100,'Assets':80,'Liabilities':50,'StockholdersEquity':30}
        facts={'us-gaap':{k:{'units':{'USD':[row(v,start='2025-01-01' if k=='Revenues' else None)]}} for k,v in tags.items()}}
        self.assertIn('within',normalize({'facts':facts},1234)['check'])
if __name__=='__main__':unittest.main()
