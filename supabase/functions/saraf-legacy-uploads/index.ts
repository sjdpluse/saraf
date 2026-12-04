import {handleCustomer} from './handler.ts';

Deno.serve(request => handleCustomer(request));
