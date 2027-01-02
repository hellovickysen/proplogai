// Keep old clients from registering even during a checkout outage.
export function POST(){
  return Response.json({saved:false,closed:true},{status:410});
}
