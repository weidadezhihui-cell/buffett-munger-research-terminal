#!/usr/bin/env python3
"""Fetch SEC reported facts and optional licensed daily closing prices.
Public source: https://www.sec.gov/search-filings/edgar-application-programming-interfaces
No missing values are replaced with zero. No legacy valuation inputs are overwritten.
"""
import datetime as dt
import json, os, re, time, urllib.request, urllib.parse, math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'js' / 'daily-data.js'
PREFIX = 'window.DAILY_DATA = '
COMPANIES = {'AAPL':320193, 'MSFT':789019, 'NVDA':1045810, 'TSM':1046179, 'BRK.B':1067983}
FIELDS = {
 'revenue': ('flow', ['RevenueFromContractWithCustomerExcludingAssessedTax','Revenues','SalesRevenueNet','Revenue']),
 'operating_income': ('flow',['OperatingIncomeLoss','ProfitLossFromOperatingActivities']),
 'net_income': ('flow',['NetIncomeLoss','ProfitLossAttributableToOwnersOfParent','ProfitLoss']),
 'operating_cash': ('flow',['NetCashProvidedByUsedInOperatingActivities','CashFlowsFromUsedInOperatingActivities']),
 'assets': ('stock',['Assets']), 'liabilities':('stock',['Liabilities']), 'equity':('stock',['StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest','StockholdersEquity','Equity']),
}
ANNUAL = {'10-K','10-K/A','20-F','20-F/A','40-F','40-F/A'}

def now(): return dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
def fetch(url, ua):
    # Do not echo URLs or exception messages: provider URLs may contain credentials.
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':ua,'Accept':'application/json'}),timeout=35) as r:
                return json.load(r)
        except Exception:
            if attempt==2: raise RuntimeError('Data provider request failed') from None
            time.sleep(2**(attempt+1))

def annual_rows(facts, tags, kind):
    for ns in ('us-gaap','ifrs-full'):
        for priority,tag in enumerate(tags):
            for unit, rows in facts.get(ns,{}).get(tag,{}).get('units',{}).items():
                if not re.fullmatch(r'[A-Z]{3}',unit): continue
                for row in rows:
                    try:
                        if row['form'] not in ANNUAL or not isinstance(row['val'],(int,float)) or not math.isfinite(row['val']): continue
                        end=dt.date.fromisoformat(row['end']); filed=dt.date.fromisoformat(row['filed'])
                        if end>filed or filed>dt.date.today() or not re.fullmatch(r'\d{10}-\d{2}-\d{6}',row['accn']): continue
                        if kind=='flow':
                            days=(end-dt.date.fromisoformat(row['start'])).days+1
                            if not 350<=days<=380: continue
                        elif row.get('start'): continue
                        yield dict(value=row['val'],unit=unit,period_end=row['end'],period_start=row.get('start'),filed=row['filed'],form=row['form'],accession=row['accn'],tag=ns+':'+tag,priority=priority)
                    except (KeyError,ValueError,TypeError): continue

def choose(rows, end=None):
    rows=[x for x in rows if end is None or x['period_end']==end]
    if not rows: return None
    # Prefer the latest period, then concept priority; within a concept choose latest filing.
    rows.sort(key=lambda x:(x['period_end'],-x['priority'],x['filed'],x['accession']),reverse=True)
    top=rows[0].copy(); top.pop('priority',None)
    # Ambiguous same-tag, same-date observations are not published as a single fact.
    if any(x['period_end']==top['period_end'] and x['tag']==top['tag'] and x['unit']==top['unit'] and x['filed']==top['filed'] and x['accession']==top['accession'] and x['value']!=top['value'] for x in rows): return None
    return top

def normalize(companyfacts, cik):
    facts=companyfacts.get('facts',{})
    revenue=choose(list(annual_rows(facts,FIELDS['revenue'][1],'flow')))
    if not revenue: return {'annual_period':None,'metrics':{},'check':'No comparable reported annual revenue found'}
    end=revenue['period_end']; metrics={}
    for key,(kind,tags) in FIELDS.items():
        rows=list(annual_rows(facts,tags,kind)); row=choose(rows,end)
        if not row: continue
        row['source_url']=f"https://www.sec.gov/Archives/edgar/data/{cik}/{row['accession'].replace('-','')}/{row['accession']}-index.htm"
        row['classification']='reported XBRL; not independently reconciled'
        if kind=='flow':
            prior=choose([r for r in rows if r['tag']==row['tag'] and r['unit']==row['unit'] and 350<=(dt.date.fromisoformat(end)-dt.date.fromisoformat(r['period_end'])).days<=380])
            if prior and prior['value']>0: row['prior_value']=prior['value']; row['prior_period_end']=prior['period_end']; row['change_pct']=(row['value']/prior['value']-1)*100
        metrics[key]=row
    check='Not independently reconciled'
    a,l,e=(metrics.get(k) for k in ('assets','liabilities','equity'))
    if all((a,l,e)) and len({x['unit'] for x in (a,l,e)})==1:
        diff=a['value']-l['value']-e['value']; tol=max(1,abs(a['value'])*0.001)
        check='Balance-sheet identity within 0.1% (not a full audit)' if abs(diff)<=tol else 'Balance-sheet identity mismatch; review required'
    return {'annual_period':end,'metrics':metrics,'check':check}

def load_previous():
    try:
        raw=OUTPUT.read_text(); return json.loads(raw.removeprefix(PREFIX).strip().removesuffix(';'))
    except Exception: return {'companies':{}}

def main():
    previous=load_previous(); result={'last_attempt':now(),'companies':{}}
    contact=os.environ.get('SEC_CONTACT_EMAIL','').strip()
    if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',contact): contact=''
    ua='BuffettMungerResearch '+contact
    key=os.environ.get('FMP_API_KEY','').strip()
    quotes=bool(key and os.environ.get('PUBLISH_LICENSED_QUOTES','').lower()=='true')
    for symbol,cik in COMPANIES.items():
        old=previous.get('companies',{}).get(symbol,{})
        out=dict(old); out['cik']=cik; out['sec_url']=f'https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json'; out['attempt_at']=result['last_attempt']
        if contact:
            try:
                data=fetch(out['sec_url'],ua)
                if data.get('cik') not in (cik,str(cik)): raise ValueError('CIK mismatch')
                latest=normalize(data,cik)
                if not latest['metrics']: raise ValueError('No usable facts')
                if old.get('annual_period') and latest['annual_period']<old['annual_period']: raise ValueError('Period regression')
                out.update(latest); out['sec_status']='success'; out['last_success']=now()
                time.sleep(.25)
                try:
                    filings=fetch(f'https://data.sec.gov/submissions/CIK{cik:010d}.json',ua)['filings']['recent']
                    out['filings']=[{'form':f,'filed':d,'url':f'https://www.sec.gov/Archives/edgar/data/{cik}/{a.replace("-","")}/{a}-index.htm'} for f,d,a in zip(filings['form'],filings['filingDate'],filings['accessionNumber']) if f in {'10-K','10-Q','20-F','6-K','8-K','10-K/A','10-Q/A','20-F/A'} and re.fullmatch(r'\d{10}-\d{2}-\d{6}',a)][:5]
                    out['filings_status']='success'
                except Exception: out['filings_status']='failed; previous filings retained'
                time.sleep(.25)
            except Exception: out['sec_status']='failed; previous data retained'
        else: out['sec_status']='not configured; SEC_CONTACT_EMAIL required'
        if quotes:
            try:
                # TSM here is the USD ADR, not the TWD ordinary share in the legacy model.
                qs='BRK-B' if symbol=='BRK.B' else symbol
                start=(dt.date.today()-dt.timedelta(days=14)).isoformat()
                url='https://financialmodelingprep.com/stable/historical-price-eod/full?'+urllib.parse.urlencode({'symbol':qs,'from':start,'apikey':key})
                rows=fetch(url,'BuffettMungerResearch')
                valid=[r for r in rows if r.get('symbol')==qs and isinstance(r.get('close'),(int,float)) and math.isfinite(r['close']) and r['close']>0 and start<=r.get('date','')<=dt.date.today().isoformat()]
                row=max(valid,key=lambda r:r['date']); dt.date.fromisoformat(row['date'])
                if old.get('quote',{}).get('date','')>row['date']: raise ValueError('Price date regression')
                out['quote']={'symbol':qs,'currency':'USD','date':row['date'],'close':row['close'],'source':'FMP historical-price-eod/full'}; out['quote_status']='success'
            except Exception: out['quote_status']='failed; previous quote retained'
        else:
            out.pop('quote',None); out['quote_status']='disabled; licensed public display and API key required'
        result['companies'][symbol]=out
        print(symbol, out['sec_status'], out['quote_status'])
    OUTPUT.write_text(PREFIX+json.dumps(result,ensure_ascii=True,separators=(',',':')).replace('<','\\u003c')+';\n',encoding='utf-8')

if __name__=='__main__': main()
