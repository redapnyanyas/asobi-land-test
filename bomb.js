function drawBomb(ctx,bombImage,x,y,unit,n){
    ctx.save();
    ctx.beginPath();ctx.arc(x,y,unit*.61,0,Math.PI*2);
    ctx.fillStyle='#292740';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();
    if(bombImage.naturalWidth)ctx.drawImage(bombImage,x-unit*.72,y-unit*1.14,unit*1.78,unit*1.78);
    ctx.font='1000 '+Math.round(unit*.73)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineWidth=4;ctx.strokeStyle='#2b192e';ctx.strokeText(n,x,y+1);
    ctx.fillStyle=n===1?'#ffdc56':'white';ctx.fillText(n,x,y+1);
    ctx.restore();
}
