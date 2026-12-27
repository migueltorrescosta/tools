/**
 * Restaurants and fast-food places per country and raw `cuisine` value, with how many of them
 * carry a brand. Rows without ?c are the untagged places, so the totals come with the same
 * answer (about 8 s, 1 MB compressed). No HAVING: dropping rare rows would drop rare
 * combinations such as "pizza;kebab;salad" before they are split, and with them about half of
 * a typical cuisine's count in a country.
 *
 * QLever has no outline for China and India, so their provinces and states stand in, and Hong
 * Kong and Macau, which are not among those, are asked for by name. Method and gaps:
 * docs/restaurant-cuisines.md.
 */
export const FOOD_QUERY = `PREFIX osmkey: <https://www.openstreetmap.org/wiki/Key:>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
PREFIX geof: <http://www.opengis.net/def/function/geosparql/>
SELECT ?cc ?c (COUNT(?s) AS ?n) (COUNT(?br) AS ?chains) WHERE {
  { ?b <https://www.openstreetmap.org/wiki/Key:ISO3166-1:alpha2> ?cc ; osmkey:admin_level 2 .
    FILTER(?cc NOT IN ("CN", "IN")) }
  UNION { VALUES ?cc { "HK" "MO" }
    ?b <https://www.openstreetmap.org/wiki/Key:ISO3166-1:alpha2> ?cc ; osmkey:admin_level 3 . }
  UNION { ?b <https://www.openstreetmap.org/wiki/Key:ISO3166-2> ?iso ; osmkey:admin_level 4 .
    FILTER(REGEX(?iso, "^(CN|IN)-")) BIND(SUBSTR(?iso, 1, 2) AS ?cc) }
  ?b osmkey:boundary "administrative" ; geo:hasGeometry/geo:asWKT ?bg .
  VALUES ?a { "restaurant" "fast_food" }
  ?s osmkey:amenity ?a ; geo:hasGeometry/geo:asWKT ?g .
  OPTIONAL { ?s osmkey:cuisine ?c }
  OPTIONAL { ?s <https://www.openstreetmap.org/wiki/Key:brand:wikidata> ?br }
  FILTER geof:sfContains(?bg, ?g)
} GROUP BY ?cc ?c`;
