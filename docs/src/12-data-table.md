## Data table { #using_maps_data_table }

The data table lists the features of a layer, one row per feature, with the values the layer shows
on the map. It is available for thematic, event, facility, org unit, Earth Engine and GeoJSON URL
layers.

### Open the data table

-   Click the table button on a layer card to show the table of that layer. Click it again to hide
    the table.

-   Select **View** > **Show data table** to show the table again after closing it, or the table of
    the first layer when no table has been opened.

The table opens at the bottom of the map. Drag the handle in its toolbar to change its height, or
click the arrow to collapse it.

### Show several tables

Each layer keeps its own table. When several layers have a table, choose the layer in the list at
the start of the table toolbar. The table button is highlighted on every layer card with an open
table.

Closing the table with the **Close** button keeps the open tables. **View** > **Show data table**
brings back the last table shown.

### Sort rows

Click the arrows in a column header to sort the rows by that column, in ascending then descending
order. A third click returns the rows to the layer order.

### Filter rows

Click the filter button in a column header to filter the rows by that column. The filter depends on
the values in the column:

-   **Text**: rows that contain the text you type.

-   **Number**: rows equal to, not equal to, greater than or less than (or equal to) a value, or
    between two values.

-   **Values**: rows with one of the values you pick in a list, which shows how many rows have each
    value. Long lists can be searched.

-   **Date**: rows from a date, until a date, or between two dates.

Text, number and date filters can also keep the rows where the column is empty, or not empty. Click
**Apply** to filter the rows, or **Clear** to remove the filter of the column.

Each filter is shown above the table. Click a filter to change it, or its cross to remove it. Click
**Clear all** to remove every filter. The layer card also has a button to clear the filters of its
table.

Filters also apply to the map: features filtered out of the table are hidden on the map. On Earth
Engine layers, the areas filtered out are covered.

> **Note**
>
> Data table filters are temporary and are not saved with the map. The org unit hierarchy column,
> and event data elements that hold an org unit, can't be filtered yet.

### Choose the columns

Click **Configure columns** in the table toolbar to choose which columns to show and in which order.
Click **Reset to default** to go back to the default columns. The ID, org unit ID, org unit level
and geometry type columns are hidden by default, as are the extra columns of timeline and split
layers (one per period) and the band columns of Earth Engine layers.

Column settings are kept while the map is open, and are not saved with the map.

### Find a feature

-   Hover over a row to highlight its feature on the map, or over a feature on the map to highlight
    its row.

-   In a map popup, click **Show in data table** to open the table of the layer at the feature's
    row.

-   At the end of each row, click **View profile** to open the org unit profile, or the Feature
    profile for GeoJSON URL layers. Event rows have no profile.

-   At the end of each row, click **Zoom to feature** to zoom the map to its feature.

### Event layers

The table of an event layer also lists the data elements configured to display in reports. When an
event layer is clustered on the server, click **Show event details** in the table to load its
events.
