const GET_TRANSFERS = gql`
{
    token(id: "0x85ad6da4f531715bb1915a9af077cffade78a4ef") {
      id
      symbol
      name
      
      dayData(orderBy:date, orderDirection: desc, first: 1) {
        priceUSD
        volumeUSD
        date
      }
    }
  }
   
`;

export default GET_TRANSFERS;