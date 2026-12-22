## Data table { #using_maps_data_table }

The data table lists the features of a layer, one row per feature, with the values the layer shows
on the map. It is available for thematic, event, facility, org unit, Earth Engine and GeoJSON URL
layers.

### Open the data table

-   Click the table button on a layer card to show the table of that layer. Click it again to hide
    the table.

-   Select **View** > **Show data table** to show the table again after closing it, or the table of
    the top layer in the layers panel when no table has been opened.

The table opens at the bottom of the map. Drag the handle in its toolbar to change its height, or
click **Collapse** to reduce it to its toolbar and **Restore** to bring it back.

When a layer has no features, or failed to load, its table shows a message saying why instead of
rows.

### Switch tables

One table shows at a time. Each layer keeps its own table, with its own sort, filters and columns.
To show another layer's table, click the table button on its layer card, or choose the layer in
**Layer** at the start of the table toolbar. The table button is highlighted on the layer card of
the table shown.

Closing the table keeps its settings. **View** > **Show data table** brings back the last table
shown.

### Sort rows

Click the arrows in a column header to sort the rows by that column, in ascending then descending
order. A third click returns the rows to the layer order. Columns with an option set sort in the
order of its options, not alphabetically; values that are not among its options sort with the empty
cells.

### Filter rows

Click the filter button in a column header to filter the rows by that column. A filter has one
operator, chosen in a list, and what the operator needs:

-   A value you type, compared with the column's values. The operators depend on the kind of values
    in the column:

    -   text: **contains**, **does not contain**, **exactly**, **is not**, **starts with**, **ends
        with**
    -   numbers: **between**, **equal to (=)**, **not equal to (≠)**, **greater than (>)**,
        **greater than or equal to (≥)**, **less than (<)**, **less than or equal to (≤)**
    -   dates (yyyy-mm-dd, typed or picked): **between**, **exactly**, **is not**, **after**,
        **after or including**, **before**, **before or including**
    -   times (24-hour, hh:mm): **between**, **between, across midnight** (for example 22:00 to
        06:00), **exactly**, **is not**, **after**, **after or including**, **before**, **before or
        including**

    **between** includes both values; **after** and **before** leave out the date or time typed.

-   Values picked in a list, on every column: **is one of** keeps the rows with the picked values,
    **is not one of** leaves them out. The list shows the column's values, each with its number of
    rows. **No value** stands for the rows where the column is empty, and is listed only when there
    are such rows. Columns with more than 8 values get a search box. Long lists show their first 100
    values: search to reach the others. When other columns are filtered, the list shows the values
    of the rows they keep, and says how many values they hide. Values you picked earlier are listed
    first; one that other filters now hide stays listed with 0 rows. Under **is one of**, values
    hidden by other filters can't be picked, so their rows stay left out after the other filter is
    removed.

-   Nothing, on every column: **is empty** keeps the rows where the column has no value, **is not
    empty** leaves them out.

Rows where the column is empty are kept by **does not contain**, **is not** and **not equal to
(≠)**, and by **is not one of** unless **No value** is picked. The other operators that compare with
a value leave them out.

Columns of preset values open on **is one of**: option sets, Yes/No, **Event status**, **Legend**,
**Range**, **Group**, **Org unit level**, **Geometry type**, **Color** and **Icon**. The others open
on their first operator. Click **Apply** to filter the rows, or **Clear** to remove the filter of
the column.

Each filter is shown above the table. Click a filter to change it, or its cross to remove it. Click
**Clear all** to remove every filter. On the layer card, a blue dot on the table button shows that
the layer's table has filters.

Filters also apply to the map: features filtered out of the table are hidden on the map. On Earth
Engine layers, the areas filtered out are covered.

> **Note**
>
> Data table filters are temporary and are not saved with the map.

### Choose the columns

Click **Columns** in the table toolbar to choose which columns to show and in which order. Click
**Reset to default** to go back to the default columns. Hiding a column removes its filter, and
returns the rows to their first order if they were sorted by it.

By default the table shows the org unit, the values the layer shows on the map and its Legend. Split
layers show the value of each period instead, and event layers also show the event date and status.
The other columns are hidden until you choose them:

-   the IDs, the org unit level and hierarchy, and the geometry type
-   Range, Group, Color and Icon, when the layer has a Legend, which shows the same class
-   on timeline layers, the value of each period
-   on Earth Engine layers, the band columns
-   on event layers, Last updated and the data elements the layer is not styled or labelled by

Column settings are kept while the map is open, and are not saved with the map.

When you edit a layer, its table keeps the columns you showed or hid, and the order you set. The
other columns follow the layer: an event layer styled by another data element shows that data
element instead. A filtered or sorted column stays shown. A filter or sort on a column the layer no
longer has is removed. An edit that changes the layer's legend removes the filters on Legend, Range,
Group, Color and Icon.

### Find a feature

-   Hover over a row to highlight its feature on the map, or over a feature on the map to highlight
    its row.

-   In a map popup, click **Show in data table** to open the table of the layer at the feature's
    row.

-   At the end of each row, click **View profile** to open the org unit profile, or the Feature
    profile for GeoJSON URL layers. Event rows have no profile.

-   At the end of each row, click **Zoom to feature** to zoom the map to its feature. Rows without
    coordinates are not on the map, so they can't be zoomed to.

### Event layers

The table of an event layer also lists the data elements configured to display in reports: the ones
the layer is styled or labelled by show, the others can be chosen in **Columns**. When an event
layer is clustered on the server, click **Show event details** in the table to load its events.
