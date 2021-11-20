const GET_TRANSFERS = gql`
{
    pairs(where: { 
      id: "0x140cac5f0e05cbec857e65353839fddd0d8482c1" 
    }) {
      name
      
      dayData(orderBy:date, orderDirection: desc, first: 1) {
        volumeUSD
        date
        
      }
      hourData(first: 2, 
        orderBy: date, orderDirection: desc) {
          volumeUSD
          date
          txCount
          untrackedVolumeUSD
      }
    }
}`;

export default GET_TRANSFERS