import test from 'node:test';
import assert from 'node:assert/strict';
import {listingDetails} from '../../supabase/functions/saraf-website/listingDetails.mjs';

test('WhatsApp-only and Telegram-only listings support USD, map points and negotiated prices',()=>{
  const fields={price:150,currency:'USD',negotiable:true,latitude:34.55,longitude:69.21};
  for(const method of [{whatsapp:'+93700000123'},{telegram:'pakat_demo'}]){
    const result=listingDetails({...fields,...method});
    assert.equal(result.contact,null);
    assert.deepEqual([result.currency,result.negotiable,result.latitude,result.longitude],['USD',true,34.55,69.21]);
  }
  assert.equal(listingDetails({contact:'0700000123',price:null}).negotiable,true);
});
test('invalid contacts, unsupported currencies and incomplete map points cannot be saved',()=>{
  const valid={contact:'0700000123',price:150};
  assert.equal(listingDetails({...valid,contact:null}).contact,null); // Pakat chat is a contact method.
  for(const changes of [{contact:'bad'},{currency:'EUR'},{latitude:34},{latitude:91,longitude:69},
    {whatsapp:'abc'},{telegram:'https://example.org'},{price:null,negotiable:false}]){
    assert.equal(listingDetails({...valid,...changes}),null);
  }
});
test('old clients preserve richer fields, and an explicit null removes an old map point',()=>{
  const existing={currency:'USD',negotiable:true,telegram:'pakat_demo',latitude:34,longitude:69};
  const body={contact:'0700000123',price:150};
  const value=listingDetails(body,existing);
  assert.equal(value.currency,'USD');assert.equal(value.telegram,existing.telegram);assert.equal(value.latitude,34);
  assert.equal(listingDetails({...body,latitude:null,longitude:null},existing).longitude,null);
});
