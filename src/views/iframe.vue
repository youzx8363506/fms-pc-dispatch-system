<template>
  <i-frame v-if="!!url" :src="url" />
</template>
<script>
import iFrame from "@/components/iFrame/index";
export default {
  name: "Iframe",
  components: { iFrame },
  data() {
    let url = this.$route.query.url ? Buffer.from((this.$route.query.url).replace(/\s/g, '+'), 'base64').toString() : null
    // Dataease大屏地址参数 date日期 和 dates日期范围(start,end) 需特殊处理成时间戳
    let dparam = this.$route.query.dparam;
    dparam = dparam ? JSON.parse(dparam) : null;
    if (!!dparam) {
      if (dparam.date) {
        dparam.date = new Date(dparam.date).getTime();
      }
      if (dparam.dates) {
        let dates = dparam.dates.split(',');
        for(let i = 0; i < dates.length; i++) {
          dates[i] = new Date(dates[i]).getTime();
        }
        dparam.dates = dates;
      }
      dparam = JSON.stringify(dparam);
    }

    url = url ? (url + (dparam ? ('?attachParams='+Buffer.from(dparam).toString('base64')): '')): null
    return {
      url: url
    };
  },
};
</script>
