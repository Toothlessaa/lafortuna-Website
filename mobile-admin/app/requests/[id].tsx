import { useEffect, useState } from 'react';
import { Alert, Button, ScrollView, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import type { DocumentRequest, RequestStatus } from '../../src/types';
import { AppHeader, sharedStyles } from '../../src/components/ui';

const actions: Record<RequestStatus, RequestStatus[]> = {
  Pending: ['Processing','Rejected'], Processing: ['Ready for Pickup','Rejected'],
  'Ready for Pickup': ['Released'], Released: [], Rejected: [],
};

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams<{id: string}>();
  const [request,setRequest] = useState<DocumentRequest>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  useEffect(() => {
    void supabase?.from('document_requests').select('*').eq('id',id).single().then(({data,error}) => {
      if (error) setError('Request unavailable. Check your staff access.');
      else setRequest(data);
    });
  }, [id]);
  async function change(status: RequestStatus) {
    if (!supabase || !request) return;
    setBusy(true);
    const {error} = await supabase.rpc('transition_request',{p_request:id,p_status:status});
    if (error) Alert.alert('Update failed',error.message);
    else setRequest({...request,status});
    setBusy(false);
  }
  return <View style={sharedStyles.screen}>
    <Stack.Screen options={{headerShown:false}} />
    <AppHeader title="Request detail" subtitle={request?.status ?? 'Office review'} eyebrow="Document services" />
    <ScrollView contentContainerStyle={{padding:20,gap:16}}>
      {request ? <>
        <Text style={{fontSize:21,fontWeight:'bold'}}>{request.full_name}</Text>
        <Text>{request.document_type} · {request.request_source === 'online' ? 'Online' : 'Walk-in'}</Text>
        <Text>{request.address} · {request.purok}</Text><Text>{request.contact_number}</Text>
        <Text>{request.purpose}</Text>
        <Text>{request.fee_amount ? `Cash fee: ₱${request.fee_amount.toFixed(2)}` : 'Free'}</Text>
        <Text>Verify ID, record any cash receipt and generate the document at the office before release.</Text>
        {actions[request.status].map(s=><Button key={s} title={`Mark ${s}`} disabled={busy} onPress={()=>change(s)} />)}
      </> : <Text>{error || 'Loading…'}</Text>}
    </ScrollView>
  </View>;
}
