'use strict';
{
 const callback=location.href;
 history.replaceState(null,'',location.pathname);
 if(window.opener){
  window.opener.postMessage({asobiLogin:callback},location.origin);
  window.close();
 }
}
