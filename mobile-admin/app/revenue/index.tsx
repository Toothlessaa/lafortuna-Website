import { useEffect, useState } from 'react';
import { Button, ScrollView, Text, TextInput, View } from 'react-native';
import { Stack } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { AppHeader, sharedStyles } from '../../src/components/ui';

type Report = {count:number; total:number; rows:{id:string; amount:number; document_type:string; receipt_no:string; collected_at:string}[]};

export default function RevenueScreen() {
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Manila'}).format(new Date());
  const [from,setFrom] = useState(today.slice(0,8)+'01');
  const [to,setTo] = useState(today);
  const [report,setReport] = useState<Report>();
  const [offset,setOffset] = useState(0);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  async function load(page: number) {
    if (!supabase) return;
    setBusy(true);
    const {data,error} = await supabase.rpc('cash_report',{p_from:from,p_to:to,p_offset:page});
    setReport(data); setOffset(page); setError(error?.message ?? ''); setBusy(false);
  }
  useEffect(()=>{void load(0);},[]);
  return <View style={sharedStyles.screen}>
    <Stack.Screen options={{headerShown:false}} />
    <AppHeader title="Cash report" eyebrow="Treasury" subtitle="Office collections · Manila time" />
    <ScrollView contentContainerStyle={{padding:20,gap:14}}>
      <Text>From (YYYY-MM-DD)</Text><TextInput value={from} onChangeText={v=>{setReport(undefined);setFrom(v);}} style={{padding:12,backgroundColor:'white'}} />
      <Text>Through (YYYY-MM-DD)</Text><TextInput value={to} onChangeText={v=>{setReport(undefined);setTo(v);}} style={{padding:12,backgroundColor:'white'}} />
      <Button title="Load report" disabled={busy} onPress={()=>load(0)} />
      {error ? <Text>{error}</Text> : null}
      {report && <>
        <Text style={{fontSize:20,fontWeight:'bold'}}>₱{report.total.toFixed(2)} · {report.count} receipts</Text>
        {report.rows.map(r=><View key={r.id} style={{backgroundColor:'white',padding:14}}>
          <Text style={{fontWeight:'bold'}}>OR {r.receipt_no} · ₱{r.amount.toFixed(2)}</Text>
          <Text>{r.document_type}</Text><Text>{new Date(r.collected_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'})}</Text>
        </View>)}
        <Button title="Previous" disabled={busy || !offset} onPress={()=>load(offset-50)} />
        <Button title="Next" disabled={busy || report.count<=offset+50} onPress={()=>load(offset+50)} />
      </>}
    </ScrollView>
  </View>;
}
