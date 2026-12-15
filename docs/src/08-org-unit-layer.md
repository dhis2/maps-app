## Manage organisation unit layers { #using_maps_org_unit_layer }

The organisation unit layer shows the borders and locations of your organisation units. This layer
is particularly useful if you are offline and do not have access to background maps.

![](../resources/images/maps_org_unit_layer.png)

Organisation unit layers are represented by layer cards in the layer panel. The table button shows
or hides the data table, and the more actions (three dots) button includes an option to download the
data in GeoJSON format.

### Create an organisation unit layer

To create an organisation unit layer, choose **Org units** on the **Add layer** selection. This
opens the Org unit layer configuration dialog.

#### 1. Org units

![](../resources/images/maps_org_unit_layer_dialog_ORG_UNITS.png)

-   Choose the organisation units you want to include in the layer. You can freely combine specific
    org units, organisation unit levels, organisation unit groups, and relative user organisation
    units (**User organisation unit**, **User sub-units**, **User sub-x2-units**). When user
    organisation units are selected, the map data will appear according to the assigned organisation
    units for each user in the organisation unit hierarchy.

    > **Tip**: Levels and groups act as filters within the organisation units you choose - combining
    > them will show only organisation units at those levels or in those groups that are descendants
    > of your selected organisation units.

-   **Use associated geometry**: This field is shown only if there are additional geometries
    available for your organisation units. This is typically used to show facility catchment areas.

#### 2. Style

![](../resources/images/maps_org_unit_layer_dialog_STYLE.png)

-   **Labels**: Allows labels to be shown on the layer. Font style can be modified here.

-   **Boundary color**: Allows the boundary or outline color of the organisation units to be
    changed.

-   **Point radius**: Sets the base radius when point type elements, such as facilities, are
    presented on the organisation unit layer.

-   **Count org units without coordinates**: Organisation units without coordinates are counted and
    shown in a **Data quality** section of the legend. They also appear in the data table.

-   Organisation units with coordinates can be styled with an organisation unit group set using
    different colors. Choose a group set from the list of organisation unit group sets defined for
    your DHIS2 instance.

    **Include unclassified org units**: Organisation units not belonging to any group in the
    selected group set are shown with a configurable color and label (default: "Unclassified").

Click **Add layer**.

### Modify an organisation unit layer

1.  In the layer panel, click the edit (pencil) icon on the organisation unit layer card.

2.  Modify the settings on the **Org units** and **Style** tabs as desired.

3.  Click **Update layer**.

### Filter values in an organisation unit layer

Org unit layers have a data table: click the table button on the layer card to show it.

![](../resources/images/maps_org_unit_layer_data_table.png)

The data table lists the organisation units of the layer, with their group when the layer is styled
by a group set. See [Data table](#using_maps_data_table) to sort and filter the rows and to choose
the columns.

### Open organisation unit profile

You can open the [organisation unit profile](#using_maps_org_unit_profile) in three ways:

1. Click an organisation unit on the map, then click the **View profile** button in the popup.

2. Right-click one of the organisation units on the map, and choose **View profile** from the menu.

3. In the **data table**, click **View profile** at the end of an organisation unit row.

### Navigate between organisation unit hierarchies

When there are visible organisation units on the map, you can navigate up and down in the hierarchy
without changing the organisation unit selection.

1.  Right-click one of the organisation units.

2.  Choose **Drill up one level** or **Drill down one level**.

    The drill down option is disabled if you are on the lowest level. Likewise, the drill up option
    is disabled from the highest level.

### Remove an organisation unit layer

To remove an organisation unit layer from the map, in the layer card to the left, click the _more
actions_ (three dots) icon and then click **Remove layer**.
